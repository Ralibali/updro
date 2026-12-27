-- Free leads have no end date: an agency on the trial plan can use its credits
-- until they run out. Only the trial_ends_at check is gone; the rest of the
-- function matches 20261031120000_marketplace_trust_and_notifications.sql.
-- CREATE OR REPLACE keeps the owner and the existing grants.
CREATE OR REPLACE FUNCTION public.unlock_project_for_supplier(p_project_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_uid uuid := auth.uid(); v_sp public.supplier_profiles%rowtype;
  v_project public.projects%rowtype; v_unlimited boolean; v_max integer; v_hold_until timestamptz;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Du måste vara inloggad.'; END IF;
  SELECT * INTO v_sp FROM public.supplier_profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Byråprofilen kunde inte hittas.'; END IF;
  SELECT * INTO v_project FROM public.projects WHERE id = p_project_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Uppdraget finns inte.'; END IF;
  IF EXISTS (SELECT 1 FROM public.unlocked_leads WHERE supplier_id = v_uid AND project_id = p_project_id) THEN
    RETURN jsonb_build_object('already_unlocked', true, 'credits_left', coalesce(v_sp.lead_credits, 0));
  END IF;
  IF v_project.buyer_id = v_uid THEN RAISE EXCEPTION 'Du kan inte låsa upp ditt eget uppdrag.'; END IF;
  v_max := coalesce(v_project.max_offers, 3);
  IF v_project.status IS DISTINCT FROM 'active' OR
    (SELECT count(*) FROM public.offers WHERE project_id = p_project_id) >= v_max OR
    EXISTS (SELECT 1 FROM public.offers WHERE project_id = p_project_id AND status = 'accepted') THEN
    RAISE EXCEPTION 'Uppdraget tar inte emot fler offerter.';
  END IF;
  IF public.project_slots_taken(p_project_id) >= v_max THEN
    RAISE EXCEPTION 'Alla offertplatser är reserverade av andra byråer just nu.';
  END IF;
  v_unlimited := coalesce(v_sp.plan = 'monthly', false);
  IF NOT v_unlimited THEN
    IF coalesce(v_sp.lead_credits, 0) < 1 THEN RAISE EXCEPTION 'Du har inga lead-krediter kvar.'; END IF;
    PERFORM set_config('app.privileged_write', 'on', true);
    UPDATE public.supplier_profiles SET lead_credits = coalesce(lead_credits, 0) - 1,
      trial_leads_used = CASE WHEN v_sp.plan = 'trial' THEN coalesce(trial_leads_used, 0) + 1 ELSE trial_leads_used END
      WHERE id = v_uid RETURNING * INTO v_sp;
    PERFORM set_config('app.privileged_write', 'off', true);
  END IF;
  v_hold_until := now() + public.offer_slot_hold(NOT v_unlimited);
  INSERT INTO public.unlocked_leads(supplier_id, project_id, used_trial_credit, credit_charged, hold_until)
  VALUES(v_uid, p_project_id, NOT v_unlimited AND coalesce(v_sp.plan = 'trial', false), NOT v_unlimited, v_hold_until);
  RETURN jsonb_build_object('already_unlocked', false, 'credits_left', coalesce(v_sp.lead_credits, 0),
    'reserved_until', v_hold_until);
END; $$;
