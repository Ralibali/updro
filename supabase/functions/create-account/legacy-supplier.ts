// Supplier provisioning as it runs in production before the
// 20261205123000_account_benefits and 20261214130000_verified_referrals
// migrations are applied. create-account uses it only while
// register_supplier_account does not exist, so supplier registration keeps
// working between deploying this function and applying the migrations.
// Campaign handling is unchanged from that version. Referrals are not
// applied: that version compared the uppercased input with lowercase stored
// codes, so no referral ever matched, and a match would have paid credits
// before the e-mail was confirmed. The migrations add both the matching and
// the payment at confirmation.
// Remove this file once both migrations are applied in production.

const TRIAL_LEADS = 5;
const TRIAL_DAYS = 7;

type DbError = { code?: string; message?: string } | null;
type Query = PromiseLike<{ data: unknown; error: DbError }> & {
  select(columns: string): Query;
  eq(column: string, value: unknown): Query;
  maybeSingle(): Query;
};
export type LegacyClient = {
  from(table: string): {
    insert(row: Record<string, unknown>): PromiseLike<{ error: DbError }>;
    update(row: Record<string, unknown>): { eq(column: string, value: unknown): PromiseLike<{ error: DbError }> };
    select(columns: string): Query;
  };
  auth: { admin: { deleteUser(id: string): PromiseLike<unknown> } };
};
export type SupplierArgs = {
  p_id: string; p_email: string; p_full_name: string; p_company: string; p_city: string | null;
  p_phone: string | null; p_org_number: string | null; p_slug: string; p_categories: string[];
  p_own_referral: string; p_campaign: string | null; p_referral: string | null;
};
type CampaignRow = { code: string; trial_days: number; lead_credits: number; max_uses: number; used_count: number };
export type Benefits = {
  campaign: { code: string; trialDays: number; leadCredits: number } | null;
  campaignInvalid: boolean;
  referralApplied: boolean;
};

/** PostgREST reports a function that is not in its schema cache as PGRST202. */
export const isMissingFunction = (error: DbError) => error?.code === "PGRST202" || error?.code === "42883";

export async function provisionSupplierLegacy(
  client: LegacyClient,
  args: SupplierArgs,
): Promise<{ benefits: Benefits } | { failure: "existing" | "profile" | "supplier" }> {
  const { error: profileError } = await client.from("profiles").insert({
    id: args.p_id, role: "supplier", full_name: args.p_full_name, email: args.p_email,
    company_name: args.p_company || null, city: args.p_city, phone: args.p_phone,
  });
  if (profileError) {
    if (profileError.code !== "23505") await client.auth.admin.deleteUser(args.p_id);
    return { failure: profileError.code === "23505" ? "existing" : "profile" };
  }

  let campaign: CampaignRow | null = null;
  let campaignInvalid = false;
  if (args.p_campaign) {
    const { data, error } = await client.from("campaign_codes")
      .select("code, trial_days, lead_credits, max_uses, used_count, active")
      .eq("code", args.p_campaign).eq("active", true).maybeSingle();
    if (error) console.error("create-account campaign lookup error", error.code);
    const row = data as CampaignRow | null;
    if (row && row.used_count < row.max_uses) campaign = row;
    else campaignInvalid = true;
  }

  const trialEnds = new Date();
  trialEnds.setDate(trialEnds.getDate() + (campaign?.trial_days ?? TRIAL_DAYS));
  const { error: supplierError } = await client.from("supplier_profiles").insert({
    id: args.p_id, slug: args.p_slug, plan: "trial", trial_ends_at: trialEnds.toISOString(),
    lead_credits: (campaign?.lead_credits ?? TRIAL_LEADS),
    trial_leads_used: 0, categories: args.p_categories, org_number: args.p_org_number,
    contact_name: args.p_full_name, contact_email: args.p_email, contact_phone: args.p_phone,
    referral_code: args.p_own_referral, referred_by: null,
    campaign_code: campaign?.code ?? null,
  });
  if (supplierError) {
    await client.auth.admin.deleteUser(args.p_id);
    console.error("create-account supplier error", supplierError.code);
    return { failure: "supplier" };
  }

  if (campaign) {
    const { error } = await client.from("campaign_codes")
      .update({ used_count: campaign.used_count + 1 }).eq("code", campaign.code);
    if (error) console.error("create-account campaign use-count error", error.code);
  }
  return {
    benefits: {
      campaign: campaign ? { code: campaign.code, trialDays: campaign.trial_days, leadCredits: campaign.lead_credits } : null,
      campaignInvalid,
      referralApplied: false,
    },
  };
}
