// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { expect, it } from 'vitest'

const migrations = resolve('supabase/migrations')
const sqlFile = (name: string) => readFileSync(resolve(migrations, name), 'utf8')
const original = sqlFile('20261031120000_marketplace_trust_and_notifications.sql')
const agreements = sqlFile('20260907120000_secure_offer_agreement_flow.sql')
function definition(source: string, name: string) {
  const start = source.indexOf('CREATE OR REPLACE FUNCTION public.' + name + '(')
  expect(start).toBeGreaterThanOrEqual(0)
  return source.slice(start, source.indexOf('$$;', start) + 3)
}

it('keeps offer versions, decisions and agreements consistent for both parties', async () => {
  const db = new PGlite()
  try {
    const id = (n: number) => '00000000-0000-0000-0000-' + String(n).padStart(12, '0')
    const [buyer, agency, rival, project, oldOffer] = [1, 2, 3, 4, 5].map(id)
    const query = async (statement: string, params: unknown[] = []) =>
      (await db.query<{ result: unknown }>(statement, params)).rows[0]?.result
    const user = async (uid: string) => {
      await db.exec('reset role; set role authenticated')
      await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid])
    }
    await db.exec(`
      create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; grant usage on schema auth to public;
      create function auth.uid() returns uuid language sql stable as
        $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      create function is_admin(uuid) returns boolean language sql stable as $$select false$$;
      create table profiles (id uuid primary key, full_name text, company_name text, city text, avatar_url text, email text, phone text);
      create table supplier_profiles (id uuid primary key, contact_name text, contact_email text, contact_phone text, is_verified boolean, has_fskatt boolean, credit_check_passed boolean, lead_credits int);
      create table projects (id uuid primary key, buyer_id uuid, title text, status text, offer_count int, max_offers int, updated_at timestamptz);
      create table offers (id uuid primary key default gen_random_uuid(), project_id uuid not null references projects, supplier_id uuid not null references profiles, title text not null, description text not null, price numeric(12,2) not null, delivery_weeks int, payment_plan text, attachment_url text, status text, created_at timestamptz default now(), unique(project_id,supplier_id));
      create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid, type text, title text, message text, link text);
      create table unlocked_leads (supplier_id uuid, project_id uuid);
      create table project_agreements (id uuid primary key default gen_random_uuid(), offer_id uuid references offers, project_id uuid, buyer_id uuid, supplier_id uuid, revision integer default 1, content jsonb);
      create table project_agreement_events (agreement_id uuid, revision int, actor_id uuid, action text, content jsonb);
      create schema storage; create table storage.objects (bucket_id text, name text);
      create function get_public_agencies() returns table(id uuid, avg_rating numeric, review_count int, completed_projects int) language sql as $$ select null::uuid,0,0,0 where false $$;
      create function supplier_holds_offer_slot(uuid,uuid) returns boolean language sql as $$select true$$;
      create function project_slots_taken(uuid,uuid) returns int language sql as $$select 0$$;
      create function notify_unanswered_unlocks(uuid,text,text) returns void language sql as $$select$$;
      create function normalize_agreement_delivery_plan(jsonb) returns jsonb language sql as $$select '{}'::jsonb$$;
    `)
    for (const [source, name] of [[original, 'submit_project_offer'], [original, 'decide_project_offer'], [agreements, 'get_buyer_project_offers'],
      [agreements, 'get_project_agreement'], [sqlFile('20260907130000_agreement_delivery_plans.sql'), 'update_project_agreement']]) {
      await db.exec(definition(source!, name!))
    }
    await db.query('insert into profiles(id) values($1),($2),($3)', [buyer, agency, rival])
    await db.query('insert into supplier_profiles(id,lead_credits) values($1,7),($2,5)', [agency, rival])
    await db.query("insert into projects values($1,$2,'Testprojekt','active',1,2,now())", [project, buyer])
    await db.query("insert into unlocked_leads values($1,$2)", [rival, project])
    await db.query(`insert into offers(id,project_id,supplier_id,title,description,price,payment_plan,status,attachment_url)
      values($1,$2,$3,'Ursprunglig offert','Ursprunglig beskrivning av uppdraget.',9900.10,'fixed','pending','original.pdf')`, [oldOffer, project, agency])
    const migration = readdirSync(migrations).find(name => name.endsWith('_offer_revisions.sql'))
    expect(migration).toBeTruthy()
    const revisionSql = sqlFile(migration!)
    await db.exec(revisionSql)
    // An interrupted rollout can replay the same tracked migration.
    await db.exec(revisionSql)

    const history = (offer = oldOffer) => query('select get_offer_revisions($1) as result', [offer])
    const revise = (revision: number, price = 9500.75) => query(
      "select revise_project_offer($1,$2,'Ny omfattning','Två leveranser enligt den reviderade offerten.',$3,4,'milestone') as result",
      [oldOffer, revision, price],
    )
    const decide = (offer: string, decision: string, revision: number) =>
      query('select decide_project_offer_version($1,$2,$3) as result', [offer, decision, revision])
    await user(rival!)
    const rivalOffer = await query("select submit_project_offer($1,'Andra byrån','Här är en offert från den andra byrån.',12000,3,'fixed',null) as result", [project]) as string
    expect(await history(rivalOffer)).toMatchObject([{ revision: 1, price: 12000 }])
    expect(await history()).toEqual([])
    await expect(revise(1)).rejects.toThrow()
    await user(buyer!)
    await expect(revise(1)).rejects.toThrow()
    expect(await history()).toMatchObject([{ revision: 1, price: 9900.1, attachment_url: 'original.pdf' }])

    await user(agency!)
    await expect(decide(oldOffer!, 'accepted', 1)).rejects.toThrow()
    expect(await revise(1)).toBe(2) // The project filled up when the rival submitted.
    expect(await revise(1)).toBe(2) // A lost success response may be retried.
    expect(await revise(2)).toBe(2) // No edits do not add a snapshot or notify twice.
    await expect(revise(1, 8850)).rejects.toMatchObject({ code: '40001' })
    expect(await history()).toMatchObject([
      { revision: 2, price: 9500.75, delivery_weeks: 4, payment_plan: 'milestone', attachment_url: 'original.pdf' },
      { revision: 1, price: 9900.1, payment_plan: 'fixed' },
    ])

    await user(buyer!)
    const offers = await query('select get_buyer_project_offers($1) as result', [project])
    expect(offers).toEqual(expect.arrayContaining([expect.objectContaining({ id: oldOffer, revision: 2, price: 9500.75 })]))
    await expect(decide(oldOffer!, 'accepted', 1)).rejects.toMatchObject({ code: '40001' })
    await expect(decide(oldOffer!, 'declined', 1)).rejects.toMatchObject({ code: '40001' })
    await expect(query("select decide_project_offer($1,'accepted')", [oldOffer])).rejects.toMatchObject({ code: '40001' })
    expect(await decide(oldOffer!, 'accepted', 2)).toBe(oldOffer)
    expect(await decide(oldOffer!, 'accepted', 2)).toBe(oldOffer)
    await expect(decide(rivalOffer, 'accepted', 1)).rejects.toThrow()
    const agreement = await query("select update_project_agreement($1,'create') as result", [oldOffer])
    expect(agreement).toMatchObject({ content: { offer_revision: 2, offer_title: 'Ny omfattning', price_sek: 9500.75, delivery_weeks: 4, payment_plan: 'milestone' } })
    await user(agency!)
    await expect(revise(2, 8500)).rejects.toThrow()
    await db.exec('reset role')
    expect(await query("select offer_count as result from projects where id=$1", [project])).toBe(2)
    expect(await query("select lead_credits as result from supplier_profiles where id=$1", [agency])).toBe(7)
    expect(await query("select count(*)::int as result from notifications where type='new_offer' and user_id=$1", [buyer])).toBe(2)
    expect(await query("select count(*)::int as result from notifications where type='offer_accepted'")).toBe(1)
    expect(await query("select status as result from offers where id=$1", [rivalOffer])).toBe('declined')
    await db.exec('set role anon')
    await expect(history()).rejects.toMatchObject({ code: '42501' })
  } finally {
    await db.close()
  }
}, 30000)
