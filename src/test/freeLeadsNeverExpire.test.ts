// @vitest-environment node
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, expect, it } from 'vitest'

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`
const [expired, empty, noDate, monthly, buyer] = [1, 2, 3, 4, 5].map(id)
const source = (file: string) => readFile(resolve('supabase/migrations', file), 'utf8')
let db: PGlite

const unlock = async (user: string, project: string) => {
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [user])
  await db.exec('set role authenticated')
  try { return (await db.query<{ r: { credits_left: number; already_unlocked: boolean } }>('select public.unlock_project_for_supplier($1) r', [project])).rows[0]!.r }
  finally { await db.exec('reset role') }
}
const credits = async (user: string) =>
  (await db.query<{ lead_credits: number }>('select lead_credits from supplier_profiles where id=$1', [user])).rows[0]!.lead_credits

beforeAll(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create schema auth; grant usage on schema auth, public to anon, authenticated;
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table supplier_profiles (id uuid primary key, plan text, trial_ends_at timestamptz, lead_credits int, trial_leads_used int default 0);
    create table projects (id uuid primary key, buyer_id uuid, status text, max_offers int);
    create table offers (project_id uuid, status text);
    create table unlocked_leads (supplier_id uuid, project_id uuid, used_trial_credit boolean, credit_charged boolean, hold_until timestamptz);
    create function project_slots_taken(p uuid) returns int language sql as $$select count(*)::int from public.unlocked_leads where project_id=p$$;
    create function offer_slot_hold(paid boolean) returns interval language sql as $$select interval '7 days'$$;
    insert into supplier_profiles(id,plan,trial_ends_at,lead_credits) values
      ('${expired}','trial',now()-interval '200 days',5), ('${empty}','trial',now()+interval '90 days',0),
      ('${noDate}','trial',null,1), ('${monthly}','monthly',null,0);
    insert into projects values ('${id(11)}','${buyer}','active',3), ('${id(12)}','${buyer}','active',3), ('${id(13)}','${buyer}','pending',3);
  `)
  const before = await source('20261031120000_marketplace_trust_and_notifications.sql')
  const start = before.indexOf('CREATE OR REPLACE FUNCTION public.unlock_project_for_supplier')
  await db.exec(before.slice(start, before.indexOf('END; $$;', start) + 8))
  await db.exec('revoke all on function public.unlock_project_for_supplier(uuid) from public, anon; grant execute on function public.unlock_project_for_supplier(uuid) to authenticated')
})
afterAll(() => db.close())

it('stops an agency with an old trial before the change', async () => {
  await expect(unlock(expired!, id(11))).rejects.toThrow('provperiod')
})

it('lets agencies use their free leads whenever they want after the change', async () => {
  const sql = await source('20261228001500_free_leads_never_expire.sql')
  await db.exec(sql)
  await db.exec(sql)
  expect(await unlock(expired!, id(11))).toMatchObject({ already_unlocked: false, credits_left: 4 })
  expect(await unlock(expired!, id(11))).toMatchObject({ already_unlocked: true, credits_left: 4 })
  expect(await unlock(noDate!, id(11))).toMatchObject({ credits_left: 0 })
  expect(await credits(expired!)).toBe(4)
})

it('still needs a credit, a login, an open project and a free slot', async () => {
  await expect(unlock(empty!, id(12))).rejects.toThrow('inga lead-krediter')
  await expect(unlock(expired!, id(13))).rejects.toThrow('tar inte emot fler offerter')
  await expect(unlock(buyer!, id(12))).rejects.toThrow('Byråprofilen')
  await expect(unlock('', id(12))).rejects.toThrow('inloggad')
  expect(await unlock(monthly!, id(11))).toMatchObject({ credits_left: 0 })
  await db.query(`insert into supplier_profiles(id,plan,lead_credits) values($1,'trial',2)`, [id(9)])
  await expect(unlock(id(9), id(11))).rejects.toThrow('reserverade')
  expect(await credits(id(9))).toBe(2)
  await db.exec('set role anon')
  await expect(db.query('select public.unlock_project_for_supplier($1)', [id(12)])).rejects.toThrow('permission denied')
  await db.exec('reset role')
})
