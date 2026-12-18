// @vitest-environment node
// Runs the real create-account handler against the real migrations in an
// in-memory PostgreSQL (PGlite). Auth is replaced by a local stand-in that
// writes auth.users rows; nothing reaches a live project and no e-mail is sent.
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { build } from 'esbuild'
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

const sql = (path: string) => readFileSync(resolve(path), 'utf8')
const benefits = sql('supabase/migrations/20261205123000_account_benefits.sql')
const migration = sql('supabase/migrations/20261214130000_verified_referrals_and_campaign_ledger.sql')
const rollback = sql('supabase/rollback/20261214130000_verified_referrals_and_campaign_ledger.rollback.sql')

const legacyId = '00000000-0000-0000-0000-000000000090'
let db: PGlite
let compiledHandler: string
let autoConfirm = false

type Body = Record<string, unknown>
type Supplier = {
  lead_credits: number
  referral_bonus_status: string | null
  campaign_code: string | null
  referral_code: string
  trial_ends_at: string
}

async function asService<T>(fn: () => Promise<T>) {
  await db.exec('set role service_role')
  try { return await fn() } finally { await db.exec('reset role') }
}

// The parts of the Supabase client the handler uses, backed by PGlite.
const client = {
  auth: {
    signUp: async ({ email }: { email: string }) => {
      const id = randomUUID()
      await db.query('insert into auth.users(id, email_confirmed_at) values ($1, $2)', [id, autoConfirm ? new Date().toISOString() : null])
      return { data: { user: { id, email, identities: [{ id }] }, session: autoConfirm ? { access_token: 'local' } : null }, error: null }
    },
    admin: { deleteUser: vi.fn(async (id: string) => { await db.query('delete from auth.users where id=$1', [id]); return { error: null } }) },
  },
  rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === 'consume_edge_rate_limit') return { data: true, error: null }
    if (name !== 'register_supplier_account') throw new Error(`unexpected rpc ${name}`)
    try {
      const { rows } = await asService(() => db.query<{ r: unknown }>(
        'select public.register_supplier_account($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as r',
        [args.p_id, args.p_email, args.p_full_name, args.p_company, args.p_city, args.p_phone, args.p_slug,
          args.p_categories, args.p_org_number, args.p_own_referral, args.p_campaign, args.p_referral],
      ))
      return { data: rows[0].r, error: null }
    } catch (error) {
      return { data: null, error: { code: (error as { code?: string }).code ?? 'P0001', message: String(error) } }
    }
  },
  from: (table: string) => ({
    insert: async (row: Record<string, unknown>) => {
      const keys = Object.keys(row)
      try {
        await asService(() => db.query(
          `insert into public.${table}(${keys.join(',')}) values (${keys.map((_, i) => `$${i + 1}`).join(',')})`,
          keys.map((k) => row[k]),
        ))
        return { error: null }
      } catch (error) {
        return { error: { code: (error as { code?: string }).code } }
      }
    },
  }),
}

let serve: (request: Request) => Promise<Response>
async function register(n: number, extra: Body = {}) {
  const response = await serve(new Request('https://local.invalid/create-account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: 'https://updro.se', 'x-forwarded-for': `10.0.0.${n}` },
    body: JSON.stringify({
      email: `supplier${n}@example.test`, password: 'local-test-password', role: 'supplier',
      full_name: `Supplier ${n}`, company_name: `Byrå ${n}`, categories: ['Webbutveckling'], ...extra,
    }),
  }))
  const body = await response.json()
  expect(response.status, JSON.stringify(body)).toBe(200)
  return body as { userId: string; needsEmailConfirmation: boolean; campaign: { code: string } | null; campaignInvalid: boolean; referralApplied: boolean }
}
async function supplier(userId: string) {
  return (await db.query<Supplier>(
    'select lead_credits, referral_bonus_status, campaign_code, referral_code, trial_ends_at from supplier_profiles where id=$1', [userId],
  )).rows[0]
}
const confirmEmail = (userId: string) => db.query('update auth.users set email_confirmed_at = now() where id=$1', [userId])
const trialDays = (row: Supplier) => Math.round((new Date(row.trial_ends_at).getTime() - Date.now()) / 86_400_000)

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create schema storage; create table storage.buckets(id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    insert into storage.buckets(id, public) values ('avatars',true),('logos',true),('portfolio',true),('covers',true);
    create table profiles(id uuid primary key, role text, full_name text, email text, company_name text, city text, phone text);
    create table supplier_profiles(id uuid primary key references profiles(id), slug text unique, plan text, trial_ends_at timestamptz,
      lead_credits int, trial_leads_used int, categories text[], org_number text, contact_name text, contact_email text,
      contact_phone text, referral_code text unique, referred_by text, campaign_code text, stripe_subscription_id text);
    create table campaign_codes(code text primary key, trial_days int, lead_credits int, used_count int, max_uses int, active boolean);
    grant usage on schema public to service_role; grant all on all tables in schema public to service_role;
    insert into campaign_codes values ('GRUNDARE', 365, 30, 1, 30, true);
    -- A customer from before the migration: credits and campaign history must survive.
    insert into profiles(id, role) values ('${legacyId}', 'supplier');
    insert into supplier_profiles(id, slug, referral_code, campaign_code, org_number, lead_credits, plan)
      values ('${legacyId}', 'gammal', 'gammal90', 'GRUNDARE', '556677-8899', 42, 'pro');
  `)
  await db.exec(benefits)
  await db.exec(migration)

  const sourceFile = resolve('supabase/functions/create-account/index.ts')
  const source = (await readFile(sourceFile, 'utf8'))
    .replace(/^import \{ serve \} from [^\n]+;/m, 'const serve = globalThis.__flowServe;')
    .replace(/^import \{ createClient \} from [^\n]+;/m, 'const createClient = () => globalThis.__flowClient;')
  const compiled = await build({
    stdin: { contents: source, sourcefile: sourceFile, resolveDir: dirname(sourceFile), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  compiledHandler = Buffer.from(compiled.outputFiles[0].text).toString('base64')
  vi.stubGlobal('__flowClient', client)
  vi.stubGlobal('__flowServe', (handler: typeof serve) => { serve = handler })
  vi.stubGlobal('Deno', { env: { get: (key: string) => ({
    SUPABASE_URL: 'https://local.invalid', SUPABASE_ANON_KEY: 'test-anon', SUPABASE_SERVICE_ROLE_KEY: 'test-service',
  } as Record<string, string>)[key] } })
  await import(/* @vite-ignore */ `data:text/javascript;base64,${compiledHandler}`)
}, 30000)
afterEach(() => { autoConfirm = false })
afterAll(async () => { vi.unstubAllGlobals(); await db?.close() })

describe('registration, e-mail confirmation, campaign and referral together', () => {
  let referrerId: string
  let referralCode: string

  it('registers a supplier with a campaign code and waits for confirmation', async () => {
    const result = await register(1, { campaign_code: 'grundare', org_number: '559900-1111' })
    expect(result).toMatchObject({ needsEmailConfirmation: true, campaign: { code: 'GRUNDARE' }, campaignInvalid: false })
    referrerId = result.userId
    const row = await supplier(referrerId)
    expect(row).toMatchObject({ lead_credits: 30, campaign_code: 'GRUNDARE' })
    expect(trialDays(row)).toBe(365)
    referralCode = row.referral_code
    await confirmEmail(referrerId)
    expect((await supplier(referrerId)).lead_credits).toBe(30)
  })

  it('pays a referral once, when the referred supplier confirms the address', async () => {
    const result = await register(2, { referral_code: referralCode.toUpperCase() })
    expect(result).toMatchObject({ needsEmailConfirmation: true, referralApplied: true })
    expect(await supplier(result.userId)).toMatchObject({ lead_credits: 5, referral_bonus_status: 'pending' })
    expect((await supplier(referrerId)).lead_credits).toBe(30)

    await confirmEmail(result.userId)
    expect(await supplier(result.userId)).toMatchObject({ lead_credits: 10, referral_bonus_status: 'granted' })
    expect((await supplier(referrerId)).lead_credits).toBe(40)

    // A later confirmation update (e.g. an e-mail change) pays nothing more.
    await confirmEmail(result.userId)
    expect((await supplier(referrerId)).lead_credits).toBe(40)
  })

  it('pays at registration when Auth confirms the address at once', async () => {
    autoConfirm = true
    const result = await register(3, { referral_code: referralCode })
    expect(result.needsEmailConfirmation).toBe(false)
    expect(await supplier(result.userId)).toMatchObject({ lead_credits: 10, referral_bonus_status: 'granted' })
    expect((await supplier(referrerId)).lead_credits).toBe(50)
  })

  it('combines a campaign and a referral in one registration', async () => {
    const result = await register(4, { campaign_code: 'GRUNDARE', referral_code: referralCode, org_number: '559900-4444' })
    expect(result).toMatchObject({ campaign: { code: 'GRUNDARE' }, referralApplied: true })
    expect(await supplier(result.userId)).toMatchObject({ lead_credits: 30, referral_bonus_status: 'pending' })
    await confirmEmail(result.userId)
    expect(await supplier(result.userId)).toMatchObject({ lead_credits: 35, referral_bonus_status: 'granted' })
    expect((await supplier(referrerId)).lead_credits).toBe(60)
  })

  it('refuses the campaign to a company that already redeemed it, without blocking registration', async () => {
    const again = await register(5, { campaign_code: 'GRUNDARE', org_number: '16 559900 1111' })
    expect(again).toMatchObject({ campaign: null, campaignInvalid: true })
    expect(await supplier(again.userId)).toMatchObject({ lead_credits: 5, campaign_code: null })

    const legacy = await register(6, { campaign_code: 'GRUNDARE', org_number: '5566778899' })
    expect(legacy).toMatchObject({ campaignInvalid: true })
  })

  it('ignores an unknown referral code', async () => {
    const unknown = await register(7, { referral_code: 'finnsinte' })
    expect(unknown.referralApplied).toBe(false)
    await confirmEmail(unknown.userId)
    expect(await supplier(unknown.userId)).toMatchObject({ lead_credits: 5, referral_bonus_status: null })
  })

  it('keeps existing customer credits and campaign history through migration and rollback', async () => {
    expect(await supplier(legacyId)).toMatchObject({ lead_credits: 42, campaign_code: 'GRUNDARE' })
    const history = await db.query<{ supplier_id: string }>('select supplier_id from campaign_redemptions where code = $1 order by supplier_id', ['GRUNDARE'])
    expect(history.rows.map((r) => r.supplier_id)).toContain(legacyId)
    const before = await db.query('select id, lead_credits, referral_bonus_status, campaign_code from supplier_profiles order by id')
    const ledger = await db.query('select * from campaign_redemptions order by supplier_id')

    await db.exec(rollback)
    const after = await db.query('select id, lead_credits, referral_bonus_status, campaign_code from supplier_profiles order by id')
    expect(after.rows).toEqual(before.rows)
    expect((await db.query('select * from campaign_redemptions order by supplier_id')).rows).toEqual(ledger.rows)
  })
})
