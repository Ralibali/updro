-- A single transaction provisions the supplier and records the registration benefit.
CREATE TABLE IF NOT EXISTS public.supplier_registration_receipts (
  supplier_id uuid PRIMARY KEY REFERENCES public.supplier_profiles(id) ON DELETE CASCADE,
  result jsonb NOT NULL
);
ALTER TABLE public.supplier_registration_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.supplier_registration_receipts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.supplier_registration_receipts TO service_role;

CREATE OR REPLACE FUNCTION public.register_supplier_account(
  p_id uuid, p_email text, p_full_name text, p_company text, p_city text, p_phone text,
  p_slug text, p_categories text[], p_org_number text, p_own_referral text,
  p_campaign text, p_referral text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  campaign public.campaign_codes%ROWTYPE;
  referrer uuid;
  receipt jsonb;
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text, 7));
  SELECT result INTO receipt FROM public.supplier_registration_receipts WHERE supplier_id=p_id;
  IF FOUND THEN RETURN receipt; END IF;

  INSERT INTO public.profiles(id,role,full_name,email,company_name,city,phone)
  VALUES (p_id,'supplier',p_full_name,p_email,p_company,p_city,p_phone);
  IF p_campaign IS NOT NULL THEN
    UPDATE public.campaign_codes SET used_count=used_count+1
    WHERE code=p_campaign AND active AND used_count<max_uses RETURNING * INTO campaign;
  END IF;
  IF p_referral IS NOT NULL THEN
    UPDATE public.supplier_profiles SET lead_credits=coalesce(lead_credits,0)+10
    WHERE referral_code=lower(p_referral) AND id<>p_id RETURNING id INTO referrer;
  END IF;
  INSERT INTO public.supplier_profiles
    (id,slug,plan,trial_ends_at,lead_credits,trial_leads_used,categories,org_number,
     contact_name,contact_email,contact_phone,referral_code,referred_by,campaign_code)
  VALUES (p_id,p_slug,'trial',now()+make_interval(days=>coalesce(campaign.trial_days,7)),
    coalesce(campaign.lead_credits,5)+CASE WHEN referrer IS NULL THEN 0 ELSE 5 END,
    0,p_categories,p_org_number,p_full_name,p_email,p_phone,p_own_referral,
    CASE WHEN referrer IS NULL THEN NULL ELSE lower(p_referral) END,campaign.code);
  receipt:=jsonb_build_object(
    'campaign',CASE WHEN campaign.code IS NOT NULL THEN jsonb_build_object(
      'code',campaign.code,'trialDays',campaign.trial_days,'leadCredits',campaign.lead_credits) END,
    'campaignInvalid',p_campaign IS NOT NULL AND campaign.code IS NULL,
    'referralApplied',referrer IS NOT NULL);
  INSERT INTO public.supplier_registration_receipts(supplier_id,result) VALUES(p_id,receipt);
  RETURN receipt;
END;
$$;
REVOKE ALL ON FUNCTION public.register_supplier_account(uuid,text,text,text,text,text,text,text[],text,text,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_supplier_account(uuid,text,text,text,text,text,text,text[],text,text,text,text)
  TO service_role;

CREATE OR REPLACE FUNCTION public.apply_stripe_subscription_state(
 p_event_id text, p_event_type text, p_supplier_id uuid, p_active boolean, p_subscription_id text DEFAULT NULL
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.stripe_events(stripe_event_id,event_type,supplier_id,plan,credits_added)
  VALUES(p_event_id,p_event_type,p_supplier_id,CASE WHEN p_active THEN 'monthly' ELSE 'payg' END,0)
  ON CONFLICT (stripe_event_id) DO NOTHING;
  IF NOT FOUND THEN RETURN false; END IF;
  UPDATE public.supplier_profiles
    SET plan=CASE WHEN p_active THEN 'monthly' ELSE 'payg' END,
        stripe_subscription_id=CASE WHEN p_active THEN p_subscription_id END
    WHERE id=p_supplier_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'supplier_not_found'; END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.apply_stripe_subscription_state(text,text,uuid,boolean,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_stripe_subscription_state(text,text,uuid,boolean,text) TO service_role;
