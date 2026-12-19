// @vitest-environment node
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { describe, expect, it } from 'vitest'
import {
  MIGRATIONS, PROJECT_REF, loadRuntimeMigrations, main, parseArguments,
  runRuntimeMigration, safeFailure, validateConnectionString,
} from '../../scripts/updro-runtime-migrate.mjs'

const buyer = '00000000-0000-0000-0000-000000000001'
const supplier = '00000000-0000-0000-0000-000000000002'
const project = '00000000-0000-0000-0000-000000000003'
const offer = '00000000-0000-0000-0000-000000000004'

async function fixture() {
  const db = new PGlite({ database: 'postgres' })
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    create table profiles (id uuid primary key, role text not null, full_name text,
      is_bankid_verified boolean default false, is_phone_verified boolean default false);
    alter table profiles enable row level security;
    create function is_admin(_user_id uuid) returns boolean language sql stable security definer set search_path=public as
      $$select exists(select 1 from profiles where id=_user_id and role='admin')$$;
    create table supplier_profiles (id uuid primary key, company_name text, plan text, lead_credits integer,
      trial_leads_used integer, trial_ends_at timestamptz, stripe_customer_id text, stripe_subscription_id text);
    alter table supplier_profiles enable row level security;
    grant select, insert, update on profiles, supplier_profiles to authenticated;
    grant insert on profiles, supplier_profiles to service_role;
    create policy "Users insert own profile" on profiles for insert to authenticated with check(auth.uid()=id);
    create policy "Supplier inserts own" on supplier_profiles for insert to authenticated with check(auth.uid()=id);
    create policy "Users select own profile" on profiles for select to authenticated using(auth.uid()=id);
    create policy "Users update own profile" on profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
    create table projects (id uuid primary key, buyer_id uuid, title text, status text, updated_at timestamptz);
    create table offers (id uuid primary key, project_id uuid references projects, supplier_id uuid references profiles,
      title text not null, description text not null, price numeric(12,2) not null, delivery_weeks integer,
      payment_plan text, attachment_url text, status text, created_at timestamptz default now());
    create table project_agreements (id uuid primary key default gen_random_uuid(), offer_id uuid references offers, content jsonb);
    create table notifications (id uuid primary key default gen_random_uuid(), user_id uuid, type text, title text, message text, link text);
    create table unlocked_leads (project_id uuid references projects, supplier_id uuid references profiles);
    create function notify_unanswered_unlocks(uuid,text,text) returns void language sql as $$select$$;
    create function decide_project_offer(p_offer_id uuid,p_decision text) returns uuid language sql as $$select p_offer_id$$;
    create schema drizzle;
    create table drizzle.__drizzle_migrations (id serial primary key, hash text not null, created_at bigint);
    insert into drizzle.__drizzle_migrations(hash,created_at) values ('zero',1),('one',2),('two',3),('three',1795264101263);
    create schema supabase_migrations;
    create table supabase_migrations.schema_migrations (version text primary key, name text);
    insert into supabase_migrations.schema_migrations values ('20260308000000','existing_history');
  `)
  await db.query(`insert into profiles(id,role,full_name) values ($1,'buyer','Test Beställare'),($2,'supplier','Test Byrå')`, [buyer, supplier])
  await db.query(`insert into supplier_profiles values($1,'Testbyrå','paid-yearly',17,2,'2027-03-01','cus_test_unchanged','sub_test_unchanged')`, [supplier])
  await db.query(`insert into projects values($1,$2,'Oförändrat uppdrag','active','2026-12-01')`, [project, buyer])
  await db.query(`insert into offers values($1,$2,$3,'Befintlig offert','Befintlig omfattning ska bevaras.',9900.10,4,'milestone','original.pdf','pending','2026-12-01')`, [offer, project, supplier])
  await db.query(`insert into project_agreements(offer_id,content) values($1,'{"price_sek":9900.10,"signed":true}')`, [offer])
  await db.query(`insert into notifications(user_id,type,title,message) values($1,'existing','Oförändrad','Inget utskick')`, [buyer])
  return db
}

function adapter(db: PGlite, intercept?: (sql: string) => string | undefined) {
  return {
    transaction: (readOnly: boolean, callback: (transaction: unknown) => unknown) => db.transaction(async transaction => {
      await transaction.exec(`set transaction isolation level repeatable read${readOnly ? ' read only' : ''}`)
      return callback({
        query: async (sql: string, params: unknown[] = []) => (await transaction.query(sql, params)).rows,
        exec: (sql: string) => transaction.exec(intercept?.(sql) ?? sql),
      })
    }),
  }
}

async function unchangedState(db: PGlite) {
  const state: Record<string, unknown> = {}
  for (const table of ['profiles', 'supplier_profiles', 'offers', 'projects', 'project_agreements', 'notifications']) {
    state[table] = (await db.query(`select to_jsonb(t) - ${table === 'offers' ? "'revision'" : "'__no_column__'"} as row from public.${table} t order by id`)).rows
  }
  state["drizzle"] = (await db.query('select * from drizzle.__drizzle_migrations order by id')).rows
  state["supabase"] = (await db.query('select * from supabase_migrations.schema_migrations order by version')).rows
  return state
}

async function noNewObjects(db: PGlite) {
  const result = await db.query(`select to_regnamespace('updro_runtime') as audit,
    to_regclass('public.ai_visibility_workspaces') as workspace,
    to_regclass('public.offer_revisions') as offers,
    to_regprocedure('public.guard_profile_identity_update()') as boundary`)
  expect(result.rows[0]).toEqual({ audit: null, workspace: null, offers: null, boundary: null })
}

describe('closed Updro runtime migration runner', () => {
  it('plans only the three hash-locked files offline and requires explicit apply confirmation', async () => {
    const result = await main([], { UPDRO_MIGRATION_DATABASE_URL: 'must-not-be-read-for-plan' })
    expect(result).toMatchObject({ action: 'plan', project: PROJECT_REF, databaseAccessed: false, atomic: true })
    expect(result.migrations.map((migration: { version: string }) => migration.version)).toEqual([
      '20261205121500', '20260928065603', '20261206170000',
    ])
    expect(JSON.stringify(result)).not.toContain('account_benefits')
    expect(parseArguments(['apply', `--confirm-project=${PROJECT_REF}`])).toBe('apply')
    for (const args of [['apply'], ['apply', '--confirm-project=another-project'], ['plan', '--sql=select 1'], ['apply', `--confirm-project=${PROJECT_REF}`, '--force']]) {
      expect(() => parseArguments(args)).toThrow()
    }
  })

  it('accepts only authenticated TLS targets for this project and never prints credentials', () => {
    const direct = `postgresql://postgres:SECRET@db.${PROJECT_REF}.supabase.co:5432/postgres?sslmode=require`
    const pooler = `postgresql://postgres.${PROJECT_REF}:SECRET@aws-0-eu-north-1.pooler.supabase.com:5432/postgres`
    expect(validateConnectionString(direct)).toMatchObject({ host: `db.${PROJECT_REF}.supabase.co`, port: 5432, database: 'postgres' })
    expect(validateConnectionString(pooler)).toMatchObject({ username: `postgres.${PROJECT_REF}`, port: 5432 })
    for (const value of [direct.replace(PROJECT_REF, 'anotherproject'), pooler.replace(PROJECT_REF, 'anotherproject'),
      direct.replace(':SECRET', ''), direct.replace('sslmode=require', 'sslmode=disable'),
      direct.replace('sslmode=require', 'options=-csearch_path=evil'), pooler.replace(':5432/', ':6543/'),
      direct.replace('/postgres?', '/other?'), 'postgres://postgres:SECRET@localhost/postgres']) {
      expect(() => validateConnectionString(value)).toThrow()
    }
    expect(safeFailure({ code: '28P01', message: direct, detail: 'SECRET', query: 'private data' })).toContain('28P01')
    expect(safeFailure({ code: '28P01', message: direct })).not.toContain('SECRET')
    expect(safeFailure(new Error(direct))).not.toContain('supabase.co')
  })

  it('rejects source drift before any database connection', async () => {
    const folder = await mkdtemp(resolve(tmpdir(), 'updro-runtime-source-'))
    try {
      await mkdir(resolve(folder, 'supabase/migrations'), { recursive: true })
      for (const migration of MIGRATIONS) await writeFile(resolve(folder, migration.path), await readFile(resolve(migration.path)))
      const source = resolve(folder, MIGRATIONS[2]!.path)
      await writeFile(source, `${await readFile(source, 'utf8')}\n-- unexpected edit\n`)
      await expect(loadRuntimeMigrations(folder)).rejects.toMatchObject({ code: 'SOURCE_HASH' })
    } finally { await rm(folder, { recursive: true, force: true }) }
  })

  it('preflight and dry-run remain read-only and report the pending profile boundary', async () => {
    const db = await fixture()
    try {
      const before = await unchangedState(db)
      for (const action of ['preflight', 'dry-run']) {
        const result = await runRuntimeMigration(adapter(db), action)
        expect(result).toMatchObject({ action, state: 'pending', wrote: false })
        expect(result.profileBoundary).toContainEqual({ table: 'profiles', role: 'authenticated', insertBefore: true })
      }
      await noNewObjects(db)
      expect(await unchangedState(db)).toEqual(before)
      await expect(runRuntimeMigration(adapter(db, sql => sql.startsWith('set local') ? `${sql}; create table forbidden_write(id integer)` : undefined), 'dry-run'))
        .rejects.toMatchObject({ code: '25006' })
    } finally { await db.close() }
  }, 30000)

  it('applies the boundary first, preserves all commercial records/history and is idempotent', async () => {
    const db = await fixture()
    try {
      const before = await unchangedState(db)
      expect(await runRuntimeMigration(adapter(db), 'apply')).toMatchObject({ state: 'applied', wrote: true })
      expect(await unchangedState(db)).toEqual(before)
      const audit = (await db.query('select version,source_sha256 from updro_runtime.migration_audit order by version')).rows
      expect(audit).toHaveLength(3)
      expect(audit).toEqual(expect.arrayContaining(MIGRATIONS.map(migration => ({ version: migration.version, source_sha256: migration.sha256 }))))
      expect((await db.query('select revision,price from offer_revisions')).rows).toEqual([{ revision: 1, price: '9900.10' }])
      expect(await runRuntimeMigration(adapter(db), 'apply')).toMatchObject({ state: 'already-applied', wrote: false })
      expect(await unchangedState(db)).toEqual(before)
      expect((await db.query('select version,source_sha256 from updro_runtime.migration_audit order by version')).rows).toEqual(audit)
      await db.transaction(async transaction => {
        await transaction.exec('set local role authenticated')
        await transaction.query("select set_config('request.jwt.claim.sub',$1,true)", [buyer])
        await transaction.query("update profiles set full_name='Tillåten profiländring' where id=$1", [buyer])
      })
      for (const column of ['role', 'is_bankid_verified', 'is_phone_verified']) {
        await expect(db.transaction(async transaction => {
          await transaction.exec('set local role authenticated')
          await transaction.query("select set_config('request.jwt.claim.sub',$1,true)", [buyer])
          await transaction.query(`update profiles set ${column}=${column === 'role' ? "'admin'" : 'true'} where id=$1`, [buyer])
        })).rejects.toMatchObject({ code: '42501' })
      }
      const insert = await db.query(`select has_table_privilege('service_role','profiles','INSERT') as service,
        has_any_column_privilege('authenticated','profiles','INSERT') as client`)
      expect(insert.rows[0]).toEqual({ service: true, client: false })
      const newSupplier = '00000000-0000-0000-0000-000000000005'
      await db.transaction(async transaction => {
        await transaction.exec('set local role service_role')
        await transaction.query("insert into profiles(id,role,full_name) values($1,'supplier','Ny serverregistrering')", [newSupplier])
        await transaction.query("insert into supplier_profiles(id,company_name) values($1,'Ny serverregistrerad byrå')", [newSupplier])
      })
      expect((await db.query('select id from supplier_profiles where id=$1', [newSupplier])).rows).toEqual([{ id: newSupplier }])
      for (const role of ['anon', 'authenticated']) {
        await expect(db.transaction(async transaction => {
          await transaction.exec(`set local role ${role}`)
          await transaction.query("insert into profiles(id,role) values(gen_random_uuid(),'admin')")
        })).rejects.toMatchObject({ code: '42501' })
      }
      const admin = '00000000-0000-0000-0000-000000000006'
      await db.query("insert into profiles(id,role) values($1,'admin')", [admin])
      await db.transaction(async transaction => {
        await transaction.exec('set local role authenticated')
        await transaction.query("select set_config('request.jwt.claim.sub',$1,true)", [admin])
        await transaction.query('update profiles set is_phone_verified=true where id=$1', [admin])
      })
      expect((await db.query('select is_phone_verified from profiles where id=$1', [admin])).rows[0]).toEqual({ is_phone_verified: true })
    } finally { await db.close() }
  }, 30000)

  it('rolls back earlier DDL, audit and permissions when the final migration fails', async () => {
    const db = await fixture()
    try {
      const before = await unchangedState(db)
      const migrations = await loadRuntimeMigrations()
      await expect(runRuntimeMigration(adapter(db, sql => sql === migrations[2]!.sql ? 'select 1 / 0' : undefined), 'apply'))
        .rejects.toMatchObject({ code: '22012' })
      await noNewObjects(db)
      expect(await unchangedState(db)).toEqual(before)
      expect((await db.query("select has_table_privilege('authenticated','profiles','INSERT') as allowed")).rows[0]).toEqual({ allowed: true })
      expect(await runRuntimeMigration(adapter(db), 'preflight')).toMatchObject({ state: 'pending' })
    } finally { await db.close() }
  }, 30000)

  it('rolls back if commercial values change inside the migration transaction', async () => {
    const db = await fixture()
    try {
      const before = await unchangedState(db)
      const migrations = await loadRuntimeMigrations()
      await expect(runRuntimeMigration(adapter(db, sql => sql === migrations[2]!.sql ? `${sql}; update supplier_profiles set lead_credits=999` : undefined), 'apply'))
        .rejects.toMatchObject({ code: 'PRESERVED_STATE' })
      await noNewObjects(db)
      expect(await unchangedState(db)).toEqual(before)
    } finally { await db.close() }
  }, 30000)

  it('blocks missing grants and column INSERT grants that the fixed boundary cannot repair', async () => {
    const db = await fixture()
    try {
      await db.exec('revoke insert on supplier_profiles from service_role')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'PROFILE_BOUNDARY' })
      await db.exec('grant insert on supplier_profiles to service_role; grant insert(role) on profiles to authenticated')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'PROFILE_BOUNDARY' })
      await db.exec('revoke insert(role) on profiles from authenticated; grant update(status) on offers to authenticated')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'OFFER_BOUNDARY' })
      await db.exec('revoke update(status) on offers from authenticated; grant delete on offers to anon')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'OFFER_BOUNDARY' })
      await db.exec('revoke delete on offers from anon; revoke all on function is_admin(uuid) from public,authenticated')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'BASE_PRIVILEGES' })
      await noNewObjects(db)
    } finally { await db.close() }
  }, 30000)

  it('blocks a different schema or advanced Drizzle history without repairing the ledger', async () => {
    const db = await fixture()
    try {
      await db.exec('alter table offers rename to other_offers')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'BASE_CONTRACT' })
      await db.exec("alter table other_offers rename to offers; insert into drizzle.__drizzle_migrations(hash,created_at) values ('unexpected-four',1795264101264)")
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'DRIZZLE_BASELINE' })
      expect((await db.query('select count(*)::int as count from drizzle.__drizzle_migrations')).rows[0]).toEqual({ count: 5 })
      await noNewObjects(db)
    } finally { await db.close() }
  }, 30000)

  it('does not adopt untracked objects or externally recorded versions', async () => {
    const db = await fixture()
    try {
      await db.exec('alter table offers add column revision integer')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'UNTRACKED_SCHEMA' })
      await db.exec('alter table offers drop column revision')
      await db.query('insert into supabase_migrations.schema_migrations(version,name) values($1,$2)', [MIGRATIONS[0]!.version, MIGRATIONS[0]!.name])
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'UNTRACKED_SCHEMA' })
      await noNewObjects(db)
    } finally { await db.close() }
  }, 30000)

  it('detects disabled triggers, changed function definitions and audit hash mismatch on retry', async () => {
    const db = await fixture()
    try {
      await runRuntimeMigration(adapter(db), 'apply')
      await db.exec('alter table offers disable trigger record_offer_revision')
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'SCHEMA_CONTRACT' })
      await db.exec('alter table offers enable trigger record_offer_revision')
      await db.exec(`create or replace function public.get_offer_revisions(p_offer_id uuid) returns jsonb
        language sql stable security definer set search_path='' as $$select '[]'::jsonb$$`)
      await expect(runRuntimeMigration(adapter(db), 'preflight')).rejects.toMatchObject({ code: 'SCHEMA_DRIFT' })
      await db.exec("update updro_runtime.migration_audit set source_sha256=repeat('0',64) where version='20261206170000'")
      await expect(runRuntimeMigration(adapter(db), 'apply')).rejects.toMatchObject({ code: 'AUDIT_CONTRACT' })
      expect((await db.query('select count(*)::int as count from updro_runtime.migration_audit')).rows[0]).toEqual({ count: 3 })
    } finally { await db.close() }
  }, 30000)
})
