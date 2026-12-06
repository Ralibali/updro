-- Keep a single marketplace offer and record the commercial terms of each version.
ALTER TABLE public.offers ADD COLUMN IF NOT EXISTS revision integer NOT NULL DEFAULT 1 CHECK (revision > 0);

CREATE TABLE IF NOT EXISTS public.offer_revisions (
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision > 0),
  title text NOT NULL,
  description text NOT NULL,
  price numeric(12,2) NOT NULL,
  delivery_weeks integer,
  payment_plan text,
  attachment_url text,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (offer_id, revision)
);
ALTER TABLE public.offer_revisions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.offer_revisions FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.record_offer_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.revision <> 1 THEN RAISE EXCEPTION 'En ny offert måste börja med version 1.'; END IF;
  ELSE
    IF ROW(NEW.title, NEW.description, NEW.price, NEW.delivery_weeks, NEW.payment_plan, NEW.attachment_url)
      IS NOT DISTINCT FROM ROW(OLD.title, OLD.description, OLD.price, OLD.delivery_weeks, OLD.payment_plan, OLD.attachment_url) THEN
      IF NEW.revision <> OLD.revision THEN RAISE EXCEPTION 'Offertens innehåll är oförändrat.'; END IF;
      RETURN NULL;
    END IF;
    IF OLD.status IS DISTINCT FROM 'pending' OR NEW.status IS DISTINCT FROM 'pending' THEN
      RAISE EXCEPTION 'En beslutad offert kan inte ändras.';
    END IF;
    IF NEW.revision <> OLD.revision + 1 THEN RAISE EXCEPTION 'Ogiltigt versionsnummer för ändrad offert.'; END IF;
  END IF;
  INSERT INTO public.offer_revisions
    (offer_id, revision, title, description, price, delivery_weeks, payment_plan, attachment_url, created_at)
  VALUES (NEW.id, NEW.revision, NEW.title, NEW.description, NEW.price, NEW.delivery_weeks, NEW.payment_plan,
    NEW.attachment_url, CASE WHEN TG_OP = 'INSERT' THEN coalesce(NEW.created_at, now()) ELSE now() END);
  RETURN NULL;
END; $$;
REVOKE ALL ON FUNCTION public.record_offer_revision() FROM PUBLIC, anon, authenticated, service_role;
DROP TRIGGER IF EXISTS record_offer_revision ON public.offers;
CREATE TRIGGER record_offer_revision
  AFTER INSERT OR UPDATE OF revision, title, description, price, delivery_weeks, payment_plan, attachment_url
  ON public.offers FOR EACH ROW EXECUTE FUNCTION public.record_offer_revision();

INSERT INTO public.offer_revisions
  (offer_id, revision, title, description, price, delivery_weeks, payment_plan, attachment_url, created_at)
SELECT id, revision, title, description, price, delivery_weeks, payment_plan, attachment_url, coalesce(created_at, now())
FROM public.offers WHERE revision = 1
ON CONFLICT (offer_id, revision) DO NOTHING;

-- The history has no client table privileges. The offer parties and administrators
-- have the same visibility through this function as they have for the original.
CREATE OR REPLACE FUNCTION public.get_offer_revisions(p_offer_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.revision DESC), '[]'::jsonb)
  FROM public.offer_revisions r WHERE r.offer_id = p_offer_id
    AND auth.uid() IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.offers o JOIN public.projects p ON p.id = o.project_id
      WHERE o.id = p_offer_id AND (o.supplier_id = auth.uid() OR p.buyer_id = auth.uid() OR public.is_admin(auth.uid()))
    )
$$;

CREATE OR REPLACE FUNCTION public.revise_project_offer(
  p_offer_id uuid, p_expected_revision integer, p_title text, p_description text, p_price numeric,
  p_delivery_weeks integer, p_payment_plan text
) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_title text := btrim(p_title);
  v_description text := btrim(p_description);
  v_price numeric := round(p_price, 2);
  v_payment_plan text := coalesce(p_payment_plan, 'fixed');
  v_project public.projects%rowtype;
  v_offer public.offers%rowtype;
  v_unchanged boolean;
BEGIN
  IF v_uid IS NULL THEN RAISE EXCEPTION 'Du måste vara inloggad.'; END IF;
  IF length(coalesce(v_title, '')) NOT BETWEEN 3 AND 200 THEN
    RAISE EXCEPTION 'Titeln ska innehålla 3–200 tecken.';
  END IF;
  IF length(coalesce(v_description, '')) NOT BETWEEN 20 AND 20000 THEN
    RAISE EXCEPTION 'Beskriv offerten med 20–20 000 tecken.';
  END IF;
  IF v_price IS NULL OR v_price <= 0 OR p_price > 100000000 OR p_price::text = 'NaN' THEN
    RAISE EXCEPTION 'Ange ett giltigt pris.';
  END IF;
  IF p_delivery_weeks IS NOT NULL AND p_delivery_weeks NOT BETWEEN 1 AND 520 THEN
    RAISE EXCEPTION 'Leveranstiden ska vara ett heltal mellan 1 och 520 veckor.';
  END IF;
  IF v_payment_plan NOT IN ('fixed', 'hourly', 'milestone') THEN RAISE EXCEPTION 'Ogiltig betalningsmodell.'; END IF;

  -- Decisions, submissions, claims and revisions all serialize on the project first.
  SELECT p.* INTO v_project FROM public.projects p JOIN public.offers o ON o.project_id = p.id
    WHERE o.id = p_offer_id AND o.supplier_id = v_uid FOR UPDATE OF p;
  IF NOT FOUND THEN RAISE EXCEPTION 'Bara byrån som skickade offerten kan uppdatera den.'; END IF;
  SELECT * INTO STRICT v_offer FROM public.offers
    WHERE id = p_offer_id AND project_id = v_project.id AND supplier_id = v_uid FOR UPDATE;

  v_unchanged := ROW(v_offer.title, v_offer.description, v_offer.price, v_offer.delivery_weeks, v_offer.payment_plan)
      IS NOT DISTINCT FROM ROW(v_title, v_description, v_price, p_delivery_weeks, v_payment_plan);
  IF p_expected_revision IS NULL OR p_expected_revision < 1 THEN
    RAISE EXCEPTION USING ERRCODE = '40001', MESSAGE = 'Ladda om och granska den senaste offertversionen.';
  END IF;
  IF p_expected_revision <> v_offer.revision THEN
    -- The reply may have been lost after commit. Repeating that submission is safe.
    IF p_expected_revision = v_offer.revision - 1 AND v_unchanged THEN RETURN v_offer.revision; END IF;
    RAISE EXCEPTION USING ERRCODE = '40001', MESSAGE = 'Offerten har ändrats. Ladda om och granska den senaste versionen.';
  END IF;
  IF v_offer.status IS DISTINCT FROM 'pending' OR v_project.status IS NULL OR v_project.status NOT IN ('active', 'closed')
      OR EXISTS (SELECT 1 FROM public.offers WHERE project_id = v_project.id AND status = 'accepted') THEN
    RAISE EXCEPTION 'Offerten kan inte längre uppdateras eftersom ett beslut har fattats eller uppdraget har stängts.';
  END IF;
  IF v_unchanged THEN RETURN v_offer.revision; END IF;
  UPDATE public.offers SET title = v_title, description = v_description, price = v_price,
    delivery_weeks = p_delivery_weeks, payment_plan = v_payment_plan, revision = revision + 1
    WHERE id = p_offer_id RETURNING * INTO v_offer;
  IF v_project.buyer_id IS NOT NULL THEN
    INSERT INTO public.notifications(user_id, type, title, message, link)
    VALUES(v_project.buyer_id, 'new_offer', 'Byrån har uppdaterat sin offert',
      'Granska version ' || v_offer.revision || ' av offerten för "' || v_project.title || '".',
      '/dashboard/buyer/uppdrag/' || v_project.id || '#offer-' || v_offer.id);
  END IF;
  RETURN v_offer.revision;
END; $$;

-- Pin the commercial terms used to create an agreement and its first audit event.
-- Agreement creation already holds the project lock, so this read sees the final accepted offer.
CREATE OR REPLACE FUNCTION public.pin_agreement_offer_revision()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_offer public.offers%rowtype;
BEGIN
  SELECT * INTO STRICT v_offer FROM public.offers WHERE id = NEW.offer_id AND status = 'accepted';
  NEW.content := NEW.content || jsonb_build_object('offer_revision', v_offer.revision,
    'offer_title', v_offer.title, 'scope', v_offer.title || E'\n\n' || v_offer.description, 'price_sek', v_offer.price,
    'payment_plan', coalesce(v_offer.payment_plan, 'fixed'), 'delivery_weeks', v_offer.delivery_weeks);
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.pin_agreement_offer_revision() FROM PUBLIC, anon, authenticated, service_role;
DROP TRIGGER IF EXISTS pin_agreement_offer_revision ON public.project_agreements;
CREATE TRIGGER pin_agreement_offer_revision BEFORE INSERT ON public.project_agreements
  FOR EACH ROW EXECUTE FUNCTION public.pin_agreement_offer_revision();

CREATE OR REPLACE FUNCTION public.decide_project_offer_version(p_offer_id uuid, p_decision text, p_expected_revision integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_project public.projects%rowtype; v_offer public.offers%rowtype; v_project_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Du måste vara inloggad.'; END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('accepted', 'declined') THEN RAISE EXCEPTION 'Ogiltigt beslut.'; END IF;
  SELECT project_id INTO v_project_id FROM public.offers WHERE id = p_offer_id;
  SELECT * INTO v_project FROM public.projects WHERE id = v_project_id FOR UPDATE;
  IF NOT FOUND OR v_project.buyer_id IS DISTINCT FROM auth.uid() THEN
    RAISE EXCEPTION 'Bara beställaren kan fatta beslut om offerten.';
  END IF;
  SELECT * INTO v_offer FROM public.offers WHERE id = p_offer_id FOR UPDATE;
  IF p_expected_revision IS DISTINCT FROM v_offer.revision THEN
    RAISE EXCEPTION USING ERRCODE = '40001', MESSAGE = 'Offerten har ändrats. Läs den senaste versionen innan du fattar beslut.';
  END IF;
  IF v_offer.status = p_decision THEN RETURN v_offer.id; END IF;
  IF v_project.status IS NULL OR v_project.status NOT IN ('active', 'closed') THEN
    RAISE EXCEPTION 'Uppdragets status tillåter inte nya offertbeslut.';
  END IF;
  IF v_offer.status IS DISTINCT FROM 'pending' THEN RAISE EXCEPTION 'Offerten går inte längre att välja eller avböja. Ladda om sidan.'; END IF;
  IF EXISTS (SELECT 1 FROM public.offers WHERE project_id = v_project.id AND status = 'accepted') THEN
    RAISE EXCEPTION 'En offert har redan accepterats för uppdraget.';
  END IF;
  UPDATE public.offers SET status = p_decision WHERE id = v_offer.id;
  IF p_decision = 'accepted' THEN
    WITH declined AS (
      UPDATE public.offers SET status = 'declined'
      WHERE project_id = v_project.id AND id <> v_offer.id AND status = 'pending'
      RETURNING supplier_id
    ) INSERT INTO public.notifications(user_id, type, title, message, link)
      SELECT supplier_id, 'offer_declined', 'Beställaren har valt en annan offert',
        'Tack för din offert på "' || v_project.title || '".', '/dashboard/supplier/offerter' FROM declined;
    PERFORM public.notify_unanswered_unlocks(v_project.id, 'Uppdraget har tilldelats en byrå',
      'Beställaren har valt en byrå för "' || v_project.title || '". Uppdraget tar inte emot fler offerter.');
    UPDATE public.projects SET status = 'closed', updated_at = now() WHERE id = v_project.id;
  END IF;
  INSERT INTO public.notifications(user_id, type, title, message, link)
  VALUES(v_offer.supplier_id, 'offer_' || p_decision,
    CASE WHEN p_decision = 'accepted' THEN 'Din offert har accepterats' ELSE 'Din offert har avböjts' END,
    'Beställaren har fattat beslut om "' || v_project.title || '".', '/dashboard/supplier/offerter');
  RETURN v_offer.id;
END; $$;

-- Earlier clients did not display a version. They may only decide on an original offer.
CREATE OR REPLACE FUNCTION public.decide_project_offer(p_offer_id uuid, p_decision text)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
  SELECT public.decide_project_offer_version(p_offer_id, p_decision, 1)
$$;

REVOKE ALL ON FUNCTION public.get_offer_revisions(uuid),
  public.revise_project_offer(uuid,integer,text,text,numeric,integer,text),
  public.decide_project_offer_version(uuid,text,integer), public.decide_project_offer(uuid,text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.get_offer_revisions(uuid),
  public.revise_project_offer(uuid,integer,text,text,numeric,integer,text),
  public.decide_project_offer_version(uuid,text,integer), public.decide_project_offer(uuid,text)
  TO authenticated;
NOTIFY pgrst, 'reload schema';
