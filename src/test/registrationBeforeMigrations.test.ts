// @vitest-environment node
// Production has not applied 20261205123000_account_benefits or
// 20261214130000_verified_referrals yet (docs/operations/production-repair-2026-12-14.md).
// This runs the create-account handler against a PGlite database without them,
// then applies both migrations and registers again. Auth is a local stand-in;
// nothing reaches a live project and no e-mail is sent.
import { readFileSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { build } from 'esbuild'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const sql = (path: string) => readFileSync(resolve(path), 'utf8')
let db: PGlite
let serve: (request: Request) => Promise<Response>
const errorOf = (error: unknown) => ({ code: (error as { code?: string }).code ?? 'P0001', message: String(error) })

/** The few PostgREST calls create-account makes, translated to SQL. */
function table(name: string) {
  const filters: [string, string, unknown][] = []
  const where = (offset: number) => filters.length
    ? ' where ' + filters.map(([column, op, ], i) => `${column} ${op} $${i + 1 + offset}`).join(' and ')
    : ''
  const values = () => filters.map(([, , value]) => value)
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => { filters.push([column, '=', value]); return query },
    neq: (column: string, value: unknown) => { filters.push([column, '<>', value]); return query },
    maybeSingle: () => query,
    then: (done: (value: unknown) => void, fail: (reason: unknown) => void) =>
      db.query(`select * from public.${name}${where(0)} limit 1`, values())
        .then(({ rows }) => done({ data: rows[0] ?? null, error: null }), fail),
  }
  return {
    ...query,
    insert: async (row: Record<string, unknown>) => {
      const keys = Object.keys(row)
      try {
        await db.query(`insert into public.${name}(${keys.join(',')}) values (${keys.map((_, i) => `$${i + 1}`).join(',')})`, keys.map((k) => row[k]))
        return { error: null }
      } catch (error) { return { error: errorOf(error) } }
    },
    update: (row: Record<string, unknown>) => ({
      eq: async (column: string, value: unknown) => {
        const keys = Object.keys(row)
        await db.query(`update public.${name} set ${keys.map((k, i) => `${k} = $${i + 1}`).join(', ')} where ${column} = $${keys.length + 1}`,
          [...keys.map((k) => row[k]), value])
        return { error: null }
      },
    }),
  }
}

const client = {
  auth: {
    signUp: async ({ email }: { email: string }) => {
      const id = randomUUID()
      await db.query('insert into auth.users(id) values ($1)', [id])
      return { data: { user: { id, email, identities: [{ id }] }, session: null }, error: null }
    },
    admin: { deleteUser: vi.fn(async () => ({ error: null })) },
  },
  rpc: async (name: string, args: Record<string, unknown>) => {
    if (name === 'consume_edge_rate_limit') return { data: true, error: null }
    const exists = (await db.query<{ n: number }>(`select count(*)::int n from pg_proc where proname = $1`, [name])).rows[0].n > 0
    // PostgREST answers a function missing from its schema cache with PGRST202.
    if (!exists) return { data: null, error: { code: 'PGRST202', message: `Could not find the function public.${name}` } }
    try {
      await db.exec('set role service_role')
      const { rows } = await db.query<{ r: unknown }>(
        'select public.register_supplier_account($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as r',
        [args.p_id, args.p_email, args.p_full_name, args.p_company, args.p_city, args.p_phone, args.p_slug,
          args.p_categories, args.p_org_number, args.p_own_referral, args.p_campaign, args.p_referral])
      return { data: rows[0].r, error: null }
    } catch (error) {
      return { data: null, error: errorOf(error) }
    } finally {
      await db.exec('reset role')
    }
  },
  from: table,
}

async function register(n: number, extra: Record<string, unknown> = {}) {
  const response = await serve(new Request('https://local.invalid/create-account', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', origin: 'https://updro.se' },
    body: JSON.stringify({
      email: `before${n}@example.test`, password: 'local-test-password', role: 'supplier',
      full_name: `Supplier ${n}`, company_name: `Byrå ${n}`, categories: ['Webbutveckling'], ...extra,
    }),
  }))
  const body = await response.json()
  expect(response.status, JSON.stringify(body)).toBe(200)
  return body as { userId: string; campaign: { code: string } | null; campaignInvalid: boolean; referralApplied: boolean }
}
const supplier = async (id: string) => (await db.query<{ lead_credits: number; campaign_code: string | null; referral_code: string }>(
  'select lead_credits, campaign_code, referral_code from supplier_profiles where id = $1', [id])).rows[0]
const usedCount = async () => (await db.query<{ used_count: number }>(`select used_count from campaign_codes where code = 'GRUNDARE'`)).rows[0].used_count

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create schema storage; create table storage.buckets(id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table profiles(id uuid primary key, role text, full_name text, email text, company_name text, city text, phone text);
    create table supplier_profiles(id uuid primary key references profiles(id), slug text unique, plan text, trial_ends_at timestamptz,
      lead_credits int, trial_leads_used int, categories text[], org_number text, contact_name text, contact_email text,
      contact_phone text, referral_code text unique, referred_by text, campaign_code text, stripe_subscription_id text);
    create table campaign_codes(code text primary key, trial_days int, lead_credits int, used_count int, max_uses int, active boolean);
    create table stripe_events(stripe_event_id text unique, event_type text, supplier_id uuid, plan text, credits_added integer);
    grant usage on schema public to service_role; grant all on all tables in schema public to service_role;
    insert into campaign_codes values ('GRUNDARE', 365, 30, 0, 30, true);
  `)
  const sourceFile = resolve('supabase/functions/create-account/index.ts')
  const source = (await readFile(sourceFile, 'utf8'))
    .replace(/^import \{ serve \} from [^\n]+;/m, 'const serve = globalThis.__beforeServe;')
    .replace(/^import \{ createClient \} from [^\n]+;/m, 'const createClient = () => globalThis.__beforeClient;')
  const compiled = await build({
    stdin: { contents: source, sourcefile: sourceFile, resolveDir: dirname(sourceFile), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  vi.stubGlobal('__beforeClient', client)
  vi.stubGlobal('__beforeServe', (handler: typeof serve) => { serve = handler })
  vi.stubGlobal('Deno', { env: { get: (key: string) => ({
    SUPABASE_URL: 'https://local.invalid', SUPABASE_ANON_KEY: 'test-anon', SUPABASE_SERVICE_ROLE_KEY: 'test-service',
  } as Record<string, string>)[key] } })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  await import(/* @vite-ignore */ `data:text/javascript;base64,${Buffer.from(compiled.outputFiles[0].text).toString('base64')}`)
}, 30000)
afterAll(async () => { vi.restoreAllMocks(); vi.unstubAllGlobals(); await db?.close() })

describe('create-account before the account-benefit migrations are applied', () => {
  let referrerId: string

  it('still registers suppliers and redeems campaigns, without unconfirmed referral credits', async () => {
    const first = await register(1, { campaign_code: 'grundare' })
    expect(first).toMatchObject({ campaign: { code: 'GRUNDARE' }, campaignInvalid: false, referralApplied: false })
    referrerId = first.userId
    expect(await supplier(referrerId)).toMatchObject({ lead_credits: 30, campaign_code: 'GRUNDARE' })
    expect(await usedCount()).toBe(1)

    const referred = await register(2, { referral_code: (await supplier(referrerId)).referral_code })
    expect(referred.referralApplied).toBe(false)
    expect((await supplier(referred.userId)).lead_credits).toBe(5)
    expect((await supplier(referrerId)).lead_credits).toBe(30)
    expect(client.auth.admin.deleteUser).not.toHaveBeenCalled()
  })

  it('switches to the database function once the migrations are applied', async () => {
    await db.exec(sql('supabase/migrations/20261205123000_account_benefits.sql'))
    await db.exec(sql('supabase/migrations/20261214130000_verified_referrals_and_campaign_ledger.sql'))
    const referred = await register(3, { referral_code: (await supplier(referrerId)).referral_code })
    expect(referred.referralApplied).toBe(true)
    // Credits wait for the e-mail confirmation.
    expect((await supplier(referred.userId)).lead_credits).toBe(5)
    expect((await supplier(referrerId)).lead_credits).toBe(30)
    const receipt = await db.query('select 1 from supplier_registration_receipts where supplier_id = $1', [referred.userId])
    expect(receipt.rows).toHaveLength(1)
    const pending = await db.query<{ referral_bonus_status: string }>(
      'select referral_bonus_status from supplier_profiles where id = $1', [referred.userId])
    expect(pending.rows[0].referral_bonus_status).toBe('pending')
  })
})
