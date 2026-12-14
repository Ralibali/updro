// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'

const sql = (path: string) => readFileSync(resolve(path), 'utf8')
const benefits = sql('supabase/migrations/20261205123000_account_benefits.sql')
const migration = sql('supabase/migrations/20261214130000_verified_referrals_and_campaign_ledger.sql')
const rollback = sql('supabase/rollback/20261214130000_verified_referrals_and_campaign_ledger.rollback.sql')
const id = (n: number) => '00000000-0000-0000-0000-' + String(n).padStart(12, '0')
const referrer = id(1)
let db: PGlite

type Receipt = { campaign: { code: string } | null; campaignInvalid: boolean; referralApplied: boolean }
type Supplier = { lead_credits: number; referral_bonus_status: string | null; campaign_code: string | null; trial_ends_at: string }

async function signUp(n: number, opts: { confirmed?: boolean; campaign?: string | null; referral?: string | null; org?: string | null } = {}) {
  await db.exec('reset role')
  await db.query('insert into auth.users(id, email_confirmed_at) values ($1, $2)', [id(n), opts.confirmed ? new Date().toISOString() : null])
  await db.exec('set role service_role')
  const { rows } = await db.query<{ r: Receipt }>(
    'select public.register_supplier_account($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as r',
    [id(n), `s${n}@example.test`, 'Test', 'Byrå', null, null, `byra-${n}`, ['Web'], opts.org ?? null, `ref${n}`, opts.campaign ?? null, opts.referral ?? null],
  )
  await db.exec('reset role')
  return rows[0].r
}
async function supplier(n: number) {
  await db.exec('reset role')
  return (await db.query<Supplier>('select lead_credits, referral_bonus_status, campaign_code, trial_ends_at from supplier_profiles where id=$1', [id(n)])).rows[0]
}
async function confirm(n: number) {
  await db.exec('reset role')
  await db.query('update auth.users set email_confirmed_at = now() where id = $1', [id(n)])
}
async function usedCount(code: string) {
  await db.exec('reset role')
  return (await db.query<{ used_count: number }>('select used_count from campaign_codes where code=$1', [code])).rows[0].used_count
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key, email_confirmed_at timestamptz);
    create schema storage; create table storage.buckets(id text primary key, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    insert into storage.buckets(id, public) values ('avatars',true),('logos',true),('portfolio',true),('covers',true),('offer-attachments',false);
    -- A limit someone set by hand in the dashboard: the rollback must bring it back.
    update storage.buckets set file_size_limit = 2097152, allowed_mime_types = array['image/png','image/svg+xml'] where id = 'logos';
    create table profiles(id uuid primary key, role text, full_name text, email text, company_name text, city text, phone text);
    create table supplier_profiles(id uuid primary key references profiles(id), slug text unique, plan text, trial_ends_at timestamptz,
      lead_credits int, trial_leads_used int, categories text[], org_number text, contact_name text, contact_email text,
      contact_phone text, referral_code text unique, referred_by text, campaign_code text, stripe_subscription_id text);
    create table campaign_codes(code text primary key, trial_days int, lead_credits int, used_count int, max_uses int, active boolean);
    create table stripe_events(stripe_event_id text unique, event_type text, supplier_id uuid, plan text, credits_added integer);
    grant usage on schema public to service_role; grant all on all tables in schema public to service_role;
    insert into campaign_codes values ('GRUNDARE', 365, 30, 0, 30, true), ('SISTA', 30, 20, 0, 1, true);
    -- A company that redeemed GRUNDARE before this migration.
    insert into profiles(id, role) values ('${id(90)}', 'supplier');
    insert into supplier_profiles(id, slug, referral_code, campaign_code, org_number, lead_credits)
      values ('${id(90)}', 'gammal', 'gammal90', 'GRUNDARE', '16556677-8899', 30);
  `)
  await db.exec(benefits)
})
afterAll(() => db?.close())

describe('before the migration', () => {
  it('pays the referrer the moment an unconfirmed account signs up', async () => {
    await signUp(1, { confirmed: true })
    await signUp(2, { referral: 'REF1' })
    const { rows } = await db.query<{ lead_credits: number }>('select lead_credits from supplier_profiles where id=$1', [referrer])
    expect(rows[0].lead_credits).toBe(15)
  })
})

describe('after the migration', () => {
  beforeAll(async () => {
    await db.exec('reset role')
    await db.exec(`delete from supplier_registration_receipts; delete from supplier_profiles where id <> '${id(90)}';
      delete from profiles where id <> '${id(90)}'; delete from auth.users;`)
    await db.exec(migration)
    await db.exec(migration) // re-runnable
  })
  beforeEach(async () => {
    await db.exec('reset role')
  })

  it('holds referral credits until the new account confirms its e-mail', async () => {
    await signUp(1, { confirmed: true })
    const receipt = await signUp(3, { referral: 'REF1' })
    expect(receipt.referralApplied).toBe(true)
    expect((await supplier(1)).lead_credits).toBe(5)
    expect(await supplier(3)).toMatchObject({ lead_credits: 5, referral_bonus_status: 'pending' })

    await confirm(3)
    expect((await supplier(1)).lead_credits).toBe(15)
    expect(await supplier(3)).toMatchObject({ lead_credits: 10, referral_bonus_status: 'granted' })

    await db.exec('set role service_role')
    const again = await db.query<{ r: boolean }>('select public.grant_supplier_referral_bonus($1) r', [id(3)])
    expect(again.rows[0].r).toBe(false)
    expect((await supplier(1)).lead_credits).toBe(15)
  })

  it('pays at once when Auth has already confirmed the address', async () => {
    await signUp(4, { confirmed: true, referral: 'REF1' })
    expect(await supplier(4)).toMatchObject({ lead_credits: 10, referral_bonus_status: 'granted' })
    expect((await supplier(1)).lead_credits).toBe(25)
  })

  it('never pays for accounts registered before the migration', async () => {
    await db.query('insert into auth.users(id) values ($1)', [id(5)])
    await db.query('insert into profiles(id) values ($1)', [id(5)])
    await db.query(`insert into supplier_profiles(id, slug, referred_by, lead_credits) values ($1, 'legacy', 'ref1', 10)`, [id(5)])
    await confirm(5)
    expect(await supplier(5)).toMatchObject({ lead_credits: 10, referral_bonus_status: null })
    expect((await supplier(1)).lead_credits).toBe(25)
  })

  it('does not let a failing bonus block the e-mail confirmation', async () => {
    await signUp(6, { referral: 'REF1' })
    await db.exec(`alter function public.grant_supplier_referral_bonus(uuid) rename to grant_supplier_referral_bonus_saved;
      create function public.grant_supplier_referral_bonus(uuid) returns boolean language plpgsql as $$begin raise exception 'boom'; end$$;`)
    await confirm(6)
    expect((await db.query<{ c: string | null }>('select email_confirmed_at c from auth.users where id=$1', [id(6)])).rows[0].c).not.toBeNull()
    expect((await supplier(6)).referral_bonus_status).toBe('pending')
    await db.exec(`drop function public.grant_supplier_referral_bonus(uuid);
      alter function public.grant_supplier_referral_bonus_saved(uuid) rename to grant_supplier_referral_bonus;`)
  })

  it('lets each company redeem a campaign once', async () => {
    const before = await usedCount('GRUNDARE')
    expect((await signUp(10, { campaign: 'GRUNDARE', org: '556677-1122' })).campaign?.code).toBe('GRUNDARE')
    const second = await signUp(11, { campaign: 'GRUNDARE', org: '16 556677 1122' })
    expect(second).toMatchObject({ campaign: null, campaignInvalid: true })
    expect(await supplier(11)).toMatchObject({ lead_credits: 5, campaign_code: null })
    expect(await usedCount('GRUNDARE')).toBe(before + 1)

    // Redeemed before the migration: the backfilled ledger blocks it too.
    expect(await signUp(12, { campaign: 'GRUNDARE', org: '5566778899' })).toMatchObject({ campaignInvalid: true })
    expect((await signUp(13, { campaign: 'GRUNDARE', org: '5560001111' })).campaign?.code).toBe('GRUNDARE')
  })

  it('still stops a campaign at its use limit and replays a registration without counting twice', async () => {
    expect((await signUp(20, { campaign: 'SISTA' })).campaign?.code).toBe('SISTA')
    expect(await signUp(21, { campaign: 'SISTA' })).toMatchObject({ campaignInvalid: true })
    await db.exec('set role service_role')
    const replay = await db.query<{ r: Receipt }>(
      'select public.register_supplier_account($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) as r',
      [id(20), 's20@example.test', 'Test', 'Byrå', null, null, 'byra-20', ['Web'], null, 'ref20', 'SISTA', null],
    )
    expect(replay.rows[0].r.campaign?.code).toBe('SISTA')
    expect(await usedCount('SISTA')).toBe(1)
  })

  it('keeps the bonus function and ledger away from API roles', async () => {
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`reset role; set role ${role}`)
      await expect(db.query('select public.grant_supplier_referral_bonus($1)', [id(3)])).rejects.toThrow(/permission denied/)
      await expect(db.query('select * from public.campaign_redemptions')).rejects.toThrow(/permission denied/)
    }
  })

  it('limits the public image buckets to images up to 5 MB', async () => {
    const { rows } = await db.query<{ id: string; file_size_limit: number | null; allowed_mime_types: string[] | null }>(
      'select id, file_size_limit, allowed_mime_types from storage.buckets order by id')
    for (const row of rows.filter((r) => r.id !== 'offer-attachments')) {
      expect(Number(row.file_size_limit)).toBe(5 * 1024 * 1024)
      expect(row.allowed_mime_types).toEqual(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
    }
    expect(rows.find((r) => r.id === 'offer-attachments')?.allowed_mime_types).toBeNull()
  })

  it('saves the original bucket limits once, even when the migration runs again', async () => {
    const { rows } = await db.query<{ bucket_id: string; file_size_limit: number | null; allowed_mime_types: string[] | null }>(
      `select bucket_id, file_size_limit, allowed_mime_types from migration_backup.storage_bucket_settings
       where migration = '20261214130000' order by bucket_id`)
    expect(rows.map((r) => r.bucket_id)).toEqual(['avatars', 'covers', 'logos', 'portfolio'])
    expect(rows.find((r) => r.bucket_id === 'logos')).toMatchObject({ allowed_mime_types: ['image/png', 'image/svg+xml'] })
    expect(Number(rows.find((r) => r.bucket_id === 'logos')?.file_size_limit)).toBe(2097152)
    for (const role of ['anon', 'authenticated']) {
      await db.exec(`reset role; set role ${role}`)
      await expect(db.query('select * from migration_backup.storage_bucket_settings')).rejects.toThrow(/permission denied/)
    }
  })

  it('rolls back to paying at sign-up', async () => {
    await db.exec(rollback)
    await signUp(30, { referral: 'REF1' })
    expect((await supplier(30)).lead_credits).toBe(10)
    const { rows } = await db.query<{ n: number }>(`select count(*)::int n from pg_proc where proname = 'grant_supplier_referral_bonus'`)
    expect(rows[0].n).toBe(0)
  })

  it('restores the bucket limits that were set before the migration, custom values included', async () => {
    const { rows } = await db.query<{ id: string; file_size_limit: number | null; allowed_mime_types: string[] | null }>(
      'select id, file_size_limit, allowed_mime_types from storage.buckets order by id')
    const byId = Object.fromEntries(rows.map((r) => [r.id, r]))
    expect(Number(byId.logos.file_size_limit)).toBe(2097152)
    expect(byId.logos.allowed_mime_types).toEqual(['image/png', 'image/svg+xml'])
    for (const id of ['avatars', 'portfolio', 'covers']) {
      expect(byId[id]).toMatchObject({ file_size_limit: null, allowed_mime_types: null })
    }
    const left = await db.query<{ n: number }>(`select count(*)::int n from pg_namespace where nspname = 'migration_backup'`)
    expect(left.rows[0].n).toBe(0)
    await db.exec(rollback) // a second rollback changes nothing
    expect(Number((await db.query<{ l: number }>(`select file_size_limit l from storage.buckets where id = 'logos'`)).rows[0].l)).toBe(2097152)
  })
})
