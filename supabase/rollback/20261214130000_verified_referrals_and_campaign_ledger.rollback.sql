-- Rollback for 20261214130000_verified_referrals_and_campaign_ledger.sql.
-- Restores register_supplier_account from 20261205123000 (referral bonus at
-- sign-up, no per-company campaign check), removes the confirmation trigger
-- and restores the bucket limits saved before the migration. The new
-- columns and campaign_redemptions stay, so no record of pending or paid
-- bonuses is lost. Pending bonuses are not paid
-- after rollback: list them with
--   select id, referred_by from public.supplier_profiles where referral_bonus_status = 'pending';

DROP TRIGGER IF EXISTS grant_referral_bonus_on_email_confirmed ON auth.users;
DROP FUNCTION IF EXISTS public.grant_referral_bonus_on_email_confirmed();
DROP FUNCTION IF EXISTS public.grant_supplier_referral_bonus(uuid);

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

-- Restore the bucket limits saved by the migration, custom values included.
-- Buckets without a saved row are left as they are.
DO $$
BEGIN
  IF to_regclass('migration_backup.storage_bucket_settings') IS NULL THEN
    RAISE NOTICE 'No saved bucket settings; bucket limits left unchanged.';
    RETURN;
  END IF;
  UPDATE storage.buckets b
  SET file_size_limit = s.file_size_limit,
      allowed_mime_types = s.allowed_mime_types
  FROM migration_backup.storage_bucket_settings s
  WHERE s.migration = '20261214130000' AND s.bucket_id = b.id;
  DELETE FROM migration_backup.storage_bucket_settings WHERE migration = '20261214130000';
  IF NOT EXISTS (SELECT 1 FROM migration_backup.storage_bucket_settings) THEN
    DROP TABLE migration_backup.storage_bucket_settings;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_class c JOIN pg_catalog.pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'migration_backup'
  ) THEN
    DROP SCHEMA migration_backup;
  END IF;
END
$$;
