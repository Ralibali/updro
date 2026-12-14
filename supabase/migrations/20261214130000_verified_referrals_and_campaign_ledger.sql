-- Referral credits only for confirmed accounts, and one campaign redemption
-- per account and per organisation number.
--
-- Before: register_supplier_account gave the referrer 10 leads and the new
-- supplier 5 extra the moment someone signed up, before anyone had confirmed
-- the e-mail address. Throwaway sign-ups could farm leads for a referrer.
-- Campaign uses were counted atomically, but the same company could redeem a
-- campaign again from a second account.
--
-- After: registration records the referral as pending. The bonus is paid once,
-- in one transaction, when the new supplier's e-mail address is confirmed, or
-- at registration if Auth has already confirmed it. Rows created before this
-- migration keep referral_bonus_status NULL and are never paid again.
-- Campaign redemptions go into campaign_redemptions, unique per supplier and
-- per (code, organisation number).
--
-- Rollback: supabase/rollback/20261214130000_verified_referrals_and_campaign_ledger.rollback.sql

ALTER TABLE public.supplier_profiles
  ADD COLUMN IF NOT EXISTS referral_bonus_status text,
  ADD COLUMN IF NOT EXISTS referral_bonus_granted_at timestamptz;
ALTER TABLE public.supplier_profiles DROP CONSTRAINT IF EXISTS supplier_profiles_referral_bonus_status_check;
ALTER TABLE public.supplier_profiles ADD CONSTRAINT supplier_profiles_referral_bonus_status_check
  CHECK (referral_bonus_status IS NULL OR referral_bonus_status IN ('pending', 'granted', 'void'));

CREATE TABLE IF NOT EXISTS public.campaign_redemptions (
  supplier_id uuid PRIMARY KEY REFERENCES public.supplier_profiles(id) ON DELETE CASCADE,
  code text NOT NULL REFERENCES public.campaign_codes(code),
  org_number_key text,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS campaign_redemptions_code_org_key
  ON public.campaign_redemptions (code, org_number_key) WHERE org_number_key IS NOT NULL;
ALTER TABLE public.campaign_redemptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.campaign_redemptions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.campaign_redemptions TO service_role;

-- Swedish organisation numbers: digits only, the last ten (drops a "16" prefix).
CREATE OR REPLACE FUNCTION public.org_number_key(p_org_number text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
  SELECT CASE WHEN length(d) >= 10 THEN right(d, 10) END
  FROM (SELECT regexp_replace(coalesce(p_org_number, ''), '[^0-9]', '', 'g') AS d) s
$$;

-- Earlier redemptions count, so an existing company cannot redeem again.
INSERT INTO public.campaign_redemptions (supplier_id, code, org_number_key)
SELECT sp.id, sp.campaign_code, public.org_number_key(sp.org_number)
FROM public.supplier_profiles sp
JOIN public.campaign_codes c ON c.code = sp.campaign_code
ON CONFLICT DO NOTHING;

-- Pays a pending referral bonus once the supplier's e-mail is confirmed.
-- Returns true only when this call paid it.
CREATE OR REPLACE FUNCTION public.grant_supplier_referral_bonus(p_supplier_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  supplier public.supplier_profiles%ROWTYPE;
  referrer uuid;
BEGIN
  SELECT * INTO supplier FROM public.supplier_profiles WHERE id = p_supplier_id FOR UPDATE;
  IF NOT FOUND OR supplier.referral_bonus_status IS DISTINCT FROM 'pending' THEN RETURN false; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_supplier_id AND email_confirmed_at IS NOT NULL) THEN
    RETURN false;
  END IF;

  UPDATE public.supplier_profiles SET lead_credits = coalesce(lead_credits, 0) + 10
  WHERE referral_code = supplier.referred_by AND id <> p_supplier_id
  RETURNING id INTO referrer;

  IF referrer IS NULL THEN
    -- The referring supplier no longer exists.
    UPDATE public.supplier_profiles SET referral_bonus_status = 'void' WHERE id = p_supplier_id;
    RETURN false;
  END IF;

  UPDATE public.supplier_profiles
  SET lead_credits = coalesce(lead_credits, 0) + 5,
      referral_bonus_status = 'granted',
      referral_bonus_granted_at = now()
  WHERE id = p_supplier_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_supplier_referral_bonus(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.grant_supplier_referral_bonus(uuid) TO service_role;

-- Runs when Auth confirms an e-mail address. It must never block the
-- confirmation, so a failure is logged and the bonus stays pending.
CREATE OR REPLACE FUNCTION public.grant_referral_bonus_on_email_confirmed()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  BEGIN
    PERFORM public.grant_supplier_referral_bonus(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'referral bonus for % not granted: %', NEW.id, SQLERRM;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.grant_referral_bonus_on_email_confirmed() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS grant_referral_bonus_on_email_confirmed ON auth.users;
CREATE TRIGGER grant_referral_bonus_on_email_confirmed
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.grant_referral_bonus_on_email_confirmed();

CREATE OR REPLACE FUNCTION public.register_supplier_account(
  p_id uuid, p_email text, p_full_name text, p_company text, p_city text, p_phone text,
  p_slug text, p_categories text[], p_org_number text, p_own_referral text,
  p_campaign text, p_referral text
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
  campaign public.campaign_codes%ROWTYPE;
  referrer uuid;
  receipt jsonb;
  org_key text := public.org_number_key(p_org_number);
BEGIN
  PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_id::text, 7));
  SELECT result INTO receipt FROM public.supplier_registration_receipts WHERE supplier_id=p_id;
  IF FOUND THEN RETURN receipt; END IF;

  INSERT INTO public.profiles(id,role,full_name,email,company_name,city,phone)
  VALUES (p_id,'supplier',p_full_name,p_email,p_company,p_city,p_phone);

  -- One redemption per company: a second registration for the same code and
  -- organisation number waits here, then sees the first one's redemption.
  -- The row lock from the UPDATE below serialises the use count.
  IF p_campaign IS NOT NULL AND org_key IS NOT NULL THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_campaign || ':' || org_key, 11));
  END IF;
  IF p_campaign IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.campaign_redemptions WHERE code = p_campaign AND org_number_key = org_key
  ) THEN
    UPDATE public.campaign_codes SET used_count=used_count+1
    WHERE code=p_campaign AND active AND used_count<max_uses RETURNING * INTO campaign;
  END IF;

  IF p_referral IS NOT NULL THEN
    SELECT id INTO referrer FROM public.supplier_profiles
    WHERE referral_code=lower(p_referral) AND id<>p_id;
  END IF;

  INSERT INTO public.supplier_profiles
    (id,slug,plan,trial_ends_at,lead_credits,trial_leads_used,categories,org_number,
     contact_name,contact_email,contact_phone,referral_code,referred_by,campaign_code,referral_bonus_status)
  VALUES (p_id,p_slug,'trial',now()+make_interval(days=>coalesce(campaign.trial_days,7)),
    coalesce(campaign.lead_credits,5),
    0,p_categories,p_org_number,p_full_name,p_email,p_phone,p_own_referral,
    CASE WHEN referrer IS NULL THEN NULL ELSE lower(p_referral) END,campaign.code,
    CASE WHEN referrer IS NULL THEN NULL ELSE 'pending' END);

  IF campaign.code IS NOT NULL THEN
    INSERT INTO public.campaign_redemptions(supplier_id, code, org_number_key)
    VALUES (p_id, campaign.code, org_key);
  END IF;

  -- Auth may already have confirmed the address (e.g. confirmations off).
  IF referrer IS NOT NULL THEN
    PERFORM public.grant_supplier_referral_bonus(p_id);
  END IF;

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

-- Public image buckets: images only, 5 MB. SVG is left out because a
-- public SVG can carry script. Existing files are not touched.
-- The current limits are saved first so the rollback can restore them,
-- custom values included. A second run keeps the first saved values.
CREATE SCHEMA IF NOT EXISTS migration_backup;
REVOKE ALL ON SCHEMA migration_backup FROM PUBLIC;
CREATE TABLE IF NOT EXISTS migration_backup.storage_bucket_settings (
  migration text NOT NULL,
  bucket_id text NOT NULL,
  file_size_limit bigint,
  allowed_mime_types text[],
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (migration, bucket_id)
);
ALTER TABLE migration_backup.storage_bucket_settings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON migration_backup.storage_bucket_settings FROM PUBLIC;
INSERT INTO migration_backup.storage_bucket_settings (migration, bucket_id, file_size_limit, allowed_mime_types)
SELECT '20261214130000', id, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id IN ('avatars', 'logos', 'portfolio', 'covers')
ON CONFLICT (migration, bucket_id) DO NOTHING;

UPDATE storage.buckets
SET file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
WHERE id IN ('avatars', 'logos', 'portfolio', 'covers');
