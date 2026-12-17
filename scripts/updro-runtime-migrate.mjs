#!/usr/bin/env node
// A deliberately closed migration runner: only the three reviewed files below.
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

export const PROJECT_REF = 'opgjoevvlwhsddscqmpe'
const ROOT = fileURLToPath(new URL('../', import.meta.url))
const TOOL_VERSION = 'updro-runtime-v1'
const AUDIT_TABLE = 'updro_runtime.migration_audit'
const ROLES = ['anon', 'authenticated', 'service_role']
const TABLE_PRIVILEGES = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']
const DRIZZLE_LAST_APPLIED = '1795264101263'
export const MIGRATIONS = Object.freeze([
  Object.freeze({
    version: '20261205121500', name: 'profile_registration_boundary',
    path: 'supabase/migrations/20261205121500_profile_registration_boundary.sql',
    sha256: '62262b9f3d65109f142500728f32807bf57e3fabcceb19b7304e41820b88c6cc',
    tables: [], functions: ['public.guard_profile_identity_update()'],
    triggers: [['profiles', 'guard_profile_identity_update']],
  }),
  Object.freeze({
    version: '20260928065603', name: 'ai_visibility_workspaces',
    path: 'supabase/migrations/20260928065603_ai_visibility_workspaces.sql',
    sha256: 'b099ee377a13289cb53468ee320585f1aed82e4581d40a8d690a7ac9cc88ee97',
    tables: ['ai_visibility_workspaces', 'ai_visibility_checks'], functions: [], triggers: [],
  }),
  Object.freeze({
    version: '20261206170000', name: 'offer_revisions',
    path: 'supabase/migrations/20261206170000_offer_revisions.sql',
    sha256: '7d259c5a9f65b3e884f9222e5ad2bae11ed9cc09bf61f143b30c060396f6033f',
    tables: ['offer_revisions'],
    functions: [
      'public.record_offer_revision()', 'public.pin_agreement_offer_revision()',
      'public.get_offer_revisions(uuid)',
      'public.revise_project_offer(uuid,integer,text,text,numeric,integer,text)',
      'public.decide_project_offer_version(uuid,text,integer)',
    ],
    triggers: [['offers', 'record_offer_revision'], ['project_agreements', 'pin_agreement_offer_revision']],
  }),
])
const BASE_TABLES = {
  profiles: ['id', 'role', 'is_bankid_verified', 'is_phone_verified'],
  offers: ['id', 'project_id', 'supplier_id', 'title', 'description', 'price', 'delivery_weeks', 'payment_plan', 'attachment_url', 'status', 'created_at'],
  projects: ['id', 'buyer_id', 'title', 'status', 'updated_at'],
  project_agreements: ['id', 'offer_id', 'content'],
  notifications: ['user_id', 'type', 'title', 'message', 'link'],
  supplier_profiles: ['id', 'lead_credits'],
  unlocked_leads: ['project_id', 'supplier_id'],
}
const BASE_FUNCTIONS = ['auth.uid()', 'public.is_admin(uuid)', 'public.notify_unanswered_unlocks(uuid,text,text)', 'public.decide_project_offer(uuid,text)']
const COMMERCIAL_TABLES = ['public.profiles', 'public.supplier_profiles', 'public.offers', 'public.projects', 'public.project_agreements', 'public.notifications']
const HISTORY_TABLES = ['drizzle.__drizzle_migrations', 'public.__drizzle_migrations', 'supabase_migrations.schema_migrations']
const hash = value => createHash('sha256').update(value).digest('hex')

export class RuntimeMigrationError extends Error {
  constructor(code, message) { super(message); this.name = 'RuntimeMigrationError'; this.code = code }
}
function requireCondition(condition, code, message) {
  if (!condition) throw new RuntimeMigrationError(code, message)
}

export async function loadRuntimeMigrations(root = ROOT) {
  return Promise.all(MIGRATIONS.map(async migration => {
    const sql = await readFile(resolve(root, migration.path), 'utf8')
    requireCondition(hash(sql) === migration.sha256, 'SOURCE_HASH', `Reviewed source hash differs for ${migration.version}; no SQL may run.`)
    return { ...migration, sql }
  }))
}

// Binding the authenticated TLS endpoint and pooler username to the fixed project
// is mandatory. A project-ref environment variable on its own is not identity.
export function validateConnectionString(value) {
  let url
  try { url = new URL(value) } catch { throw new RuntimeMigrationError('TARGET', 'UPDRO_MIGRATION_DATABASE_URL must be an authenticated Updro Postgres URL.') }
  let username, password
  try { username = decodeURIComponent(url.username); password = decodeURIComponent(url.password) } catch { throw new RuntimeMigrationError('TARGET', 'Invalid database URL encoding.') }
  const direct = url.hostname === `db.${PROJECT_REF}.supabase.co` && username === 'postgres' && ['', '5432'].includes(url.port)
  const pooler = /^[a-z0-9-]+\.pooler\.supabase\.com$/.test(url.hostname)
    && username === `postgres.${PROJECT_REF}` && ['', '5432'].includes(url.port)
  requireCondition(['postgres:', 'postgresql:'].includes(url.protocol) && (direct || pooler)
    && url.pathname === '/postgres' && password.length > 0 && !url.hash,
  'TARGET', 'Connection does not identify the fixed Updro project/database; no connection was opened.')
  requireCondition([...url.searchParams].every(([key, val]) => key === 'sslmode' && ['require', 'verify-full'].includes(val)),
    'TARGET', 'Only sslmode=require or sslmode=verify-full is accepted; TLS certificate verification remains mandatory.')
  // Return separate fields so query parameters cannot override driver TLS options.
  return { host: url.hostname, port: Number(url.port || 5432), database: 'postgres', username, password }
}

export function parseArguments(args) {
  const [action = 'plan', ...flags] = args
  requireCondition(['plan', 'preflight', 'dry-run', 'apply'].includes(action), 'ARGUMENT', 'Use plan, preflight, dry-run, or apply.')
  const confirmation = `--confirm-project=${PROJECT_REF}`
  requireCondition(action === 'apply' ? flags.length === 1 && flags[0] === confirmation : flags.length === 0,
    'ARGUMENT', action === 'apply' ? `Apply requires exactly ${confirmation}.` : 'Read-only commands accept no additional arguments.')
  return action
}

async function exists(db, name) {
  return (await db.query('select to_regclass($1) is not null as present', [name]))[0].present
}

async function basePreflight(db) {
  const roles = await db.query('select rolname from pg_roles where rolname = any($1::text[])', [ROLES])
  requireCondition(roles.length === ROLES.length, 'BASE_CONTRACT', 'Required Supabase roles are missing.')
  const access = (await db.query(`select
    current_database() = 'postgres' as database_ok,
    has_database_privilege(current_user, current_database(), 'CREATE') as create_schema,
    has_schema_privilege(current_user, 'public', 'CREATE') as create_public,
    has_schema_privilege('authenticated', 'public', 'USAGE') as public_usage,
    has_schema_privilege('authenticated', 'auth', 'USAGE') as auth_usage`))[0]
  requireCondition(Object.values(access).every(Boolean), 'BASE_PRIVILEGES', 'Database identity or required schema privileges are missing.')
  for (const [table, columns] of Object.entries(BASE_TABLES)) {
    const found = await db.query(`select attname from pg_attribute where attrelid = to_regclass($1)
      and attnum > 0 and not attisdropped`, [`public.${table}`])
    requireCondition(columns.every(column => found.some(row => row.attname === column)), 'BASE_CONTRACT', `Required Updro table contract is missing: ${table}.`)
    const permission = (await db.query(`select has_table_privilege(current_user, $1, 'SELECT') as readable,
      pg_has_role(current_user, relowner, 'USAGE') as owner from pg_class where oid = to_regclass($1)`, [`public.${table}`]))[0]
    requireCondition(permission?.readable && permission.owner, 'BASE_PRIVILEGES', `The migration role must own or inherit ownership of ${table}.`)
  }
  for (const name of BASE_FUNCTIONS) {
    const found = (await db.query(`select p.oid is not null as present,
      pg_has_role(current_user, p.proowner, 'USAGE') as owner
      from pg_proc p where p.oid = to_regprocedure($1)`, [name]))[0]
    requireCondition(found?.present, 'BASE_CONTRACT', `Required Updro function is missing: ${name}.`)
    if (name === 'public.decide_project_offer(uuid,text)') requireCondition(found.owner, 'BASE_PRIVILEGES', 'The migration role cannot replace the existing decision function.')
  }
  for (const name of ['auth.uid()', 'public.is_admin(uuid)']) {
    const allowed = (await db.query("select has_function_privilege('authenticated', $1, 'EXECUTE') as allowed", [name]))[0].allowed
    requireCondition(allowed, 'BASE_PRIVILEGES', `Authenticated RLS prerequisite is not executable: ${name}.`)
  }
  for (const role of ['anon', 'authenticated']) {
    const directWrite = (await db.query(`select has_table_privilege($1,'public.offers','INSERT,UPDATE,DELETE')
      or has_any_column_privilege($1,'public.offers','INSERT')
      or has_any_column_privilege($1,'public.offers','UPDATE') as allowed`, [role]))[0].allowed
    requireCondition(!directWrite, 'OFFER_BOUNDARY', `Direct ${role} writes to offers bypass the existing RPC boundary. Review the baseline separately; the fixed migrations do not repair these grants.`)
  }
  const profileBoundary = []
  for (const table of ['profiles', 'supplier_profiles']) {
    const service = (await db.query("select has_table_privilege('service_role', $1, 'INSERT') as allowed", [`public.${table}`]))[0].allowed
    requireCondition(service, 'PROFILE_BOUNDARY', `Account creation requires service_role INSERT on ${table}; this runner cannot invent missing grants.`)
    const rls = (await db.query('select relrowsecurity from pg_class where oid = to_regclass($1)', [`public.${table}`]))[0].relrowsecurity
    requireCondition(rls, 'PROFILE_BOUNDARY', `RLS must already protect ${table}.`)
    for (const role of ['anon', 'authenticated']) {
      const state = (await db.query(`select has_table_privilege($1, $2, 'INSERT') as table_insert,
        exists(select 1 from pg_attribute a cross join lateral aclexplode(a.attacl) acl
          where a.attrelid=to_regclass($2) and acl.privilege_type='INSERT'
          and case when acl.grantee=0 then true else pg_has_role($1,acl.grantee,'USAGE') end) as column_insert`,
      [role, `public.${table}`]))[0]
      requireCondition(!state.column_insert, 'PROFILE_BOUNDARY', `Explicit client column INSERT on ${table} is not repaired by the reviewed boundary migration. Review it separately; no SQL was applied.`)
      profileBoundary.push({ table, role, insertBefore: state.table_insert })
    }
  }
  const history = []
  for (const table of HISTORY_TABLES) if (await exists(db, table)) history.push(table)
  const drizzle = history.filter(table => table.endsWith('__drizzle_migrations'))
  requireCondition(drizzle.length === 1, 'DRIZZLE_BASELINE', 'Exactly one existing Drizzle history table is required; no history will be created or repaired.')
  const baseline = (await db.query(`select count(*)::int as count, max(created_at)::text as latest from ${drizzle[0]}`))[0]
  requireCondition(baseline.count === 4 && baseline.latest === DRIZZLE_LAST_APPLIED,
    'DRIZZLE_BASELINE', 'Drizzle is not at the reviewed 0000–0003 baseline. Stop and review the changed database; never mark 0004/0005 applied.')
  return { history, profileBoundary }
}

async function objectPresence(db, migration) {
  const values = []
  for (const table of migration.tables) values.push(await exists(db, `public.${table}`))
  for (const fn of migration.functions) values.push((await db.query('select to_regprocedure($1) is not null as present', [fn]))[0].present)
  for (const [table, trigger] of migration.triggers) values.push((await db.query(`select exists(select 1 from pg_trigger
    where tgrelid = to_regclass($1) and tgname = $2 and not tgisinternal) as present`, [`public.${table}`, trigger]))[0].present)
  if (migration.name === 'offer_revisions') values.push((await db.query(`select exists(select 1 from pg_attribute
    where attrelid = 'public.offers'::regclass and attname = 'revision' and not attisdropped) as present`))[0].present)
  return { any: values.some(Boolean), all: values.every(Boolean) }
}

async function auditRows(db) {
  const schema = (await db.query("select to_regnamespace('updro_runtime') is not null as present"))[0].present
  if (!schema) return []
  requireCondition(await exists(db, AUDIT_TABLE), 'AUDIT_CONTRACT', 'The dedicated audit schema exists without its history; do not repair history automatically.')
  const owner = (await db.query(`select pg_has_role(current_user, n.nspowner, 'USAGE') and
    pg_has_role(current_user, c.relowner, 'USAGE') as allowed
    from pg_namespace n join pg_class c on c.relnamespace = n.oid
    where n.nspname = 'updro_runtime' and c.relname = 'migration_audit'`))[0]?.allowed
  requireCondition(owner, 'AUDIT_CONTRACT', 'The migration role does not own its audit history.')
  for (const role of ROLES) {
    const permitted = (await db.query(`select has_schema_privilege($1, 'updro_runtime', 'USAGE,CREATE')
      or has_table_privilege($1, '${AUDIT_TABLE}', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') as permitted`, [role]))[0].permitted
    requireCondition(!permitted, 'AUDIT_CONTRACT', 'The dedicated audit history has unexpected application-role access.')
  }
  const rows = await db.query(`select version, project_ref, source_path, source_sha256, schema_sha256, tool_version from ${AUDIT_TABLE} order by version`)
  requireCondition(rows.length === MIGRATIONS.length, 'AUDIT_CONTRACT', 'Incomplete or unexpected dedicated audit history; no automatic adoption or history deletion is allowed.')
  for (const row of rows) {
    const migration = MIGRATIONS.find(item => item.version === row.version)
    requireCondition(migration && row.project_ref === PROJECT_REF && row.source_path === migration.path
      && row.source_sha256 === migration.sha256 && row.tool_version === TOOL_VERSION,
    'AUDIT_CONTRACT', 'Dedicated audit version, target, tool, or source hash does not match the reviewed manifest.')
  }
  return rows
}

async function effectiveTablePrivileges(db, table) {
  return db.query(`select role, privilege, has_table_privilege(role, $1, privilege) as allowed
    from unnest($2::text[]) role cross join unnest($3::text[]) privilege order by role, privilege`,
  [`public.${table}`, ROLES, TABLE_PRIVILEGES])
}

async function verifyAppliedContract(db, migration) {
  requireCondition((await objectPresence(db, migration)).all, 'SCHEMA_CONTRACT', `The full object group is missing or partial: ${migration.name}.`)
  for (const [table, trigger] of migration.triggers) {
    const expectedType = trigger === 'record_offer_revision' ? 21 : trigger === 'pin_agreement_offer_revision' ? 7 : 19
    const state = (await db.query(`select t.tgtype, t.tgenabled, t.tgisinternal,
      t.tgfoid=to_regprocedure($3) as function_ok, pg_has_role(current_user,p.proowner,'USAGE') as owner_ok
      from pg_trigger t join pg_proc p on p.oid=t.tgfoid where t.tgrelid=to_regclass($1) and t.tgname=$2`,
    [`public.${table}`, trigger, `public.${trigger}()`]))[0]
    requireCondition(state && state.tgtype === expectedType && ['O', 'A'].includes(state.tgenabled)
      && !state.tgisinternal && state.function_ok && state.owner_ok,
    'SCHEMA_CONTRACT', `Required trigger is disabled or changed: ${trigger}.`)
  }
  if (migration.name === 'profile_registration_boundary') {
    for (const table of ['profiles', 'supplier_profiles']) {
      for (const role of ['anon', 'authenticated']) {
        const allowed = (await db.query(`select has_table_privilege($1,$2,'INSERT')
          or has_any_column_privilege($1,$2,'INSERT') as allowed`, [role, `public.${table}`]))[0].allowed
        requireCondition(!allowed, 'PROFILE_BOUNDARY', `Client INSERT remains on ${table}; roll back instead of broadening the reviewed migration.`)
      }
      const service = (await db.query("select has_table_privilege('service_role',$1,'INSERT') as allowed", [`public.${table}`]))[0].allowed
      requireCondition(service, 'PROFILE_BOUNDARY', `Account creation lost service_role INSERT on ${table}.`)
    }
    const policies = await db.query(`select polname from pg_policy where
      (polrelid='public.profiles'::regclass and polname='Users insert own profile') or
      (polrelid='public.supplier_profiles'::regclass and polname='Supplier inserts own')`)
    requireCondition(policies.length === 0, 'PROFILE_BOUNDARY', 'A legacy profile insert policy remains.')
    const guard = (await db.query(`select t.tgtype, t.tgenabled, t.tgattr::text as columns,
      p.prosecdef, p.proconfig, p.prosrc from pg_trigger t join pg_proc p on p.oid=t.tgfoid
      where t.tgrelid='public.profiles'::regclass and t.tgname='guard_profile_identity_update'
        and p.oid=to_regprocedure('public.guard_profile_identity_update()')`))[0]
    const expectedBody = `BEGIN
      IF (NEW.role, NEW.is_bankid_verified, NEW.is_phone_verified)
           IS DISTINCT FROM (OLD.role, OLD.is_bankid_verified, OLD.is_phone_verified)
         AND current_user IN ('authenticated', 'anon')
         AND NOT COALESCE(public.is_admin(auth.uid()), false) THEN
        RAISE EXCEPTION 'Profile identity requires an administrator' USING ERRCODE = '42501';
      END IF;
      RETURN NEW;
    END;`
    const normalize = value => value.replace(/\s+/g, ' ').trim()
    requireCondition(guard && guard.tgtype === 19 && ['O', 'A'].includes(guard.tgenabled) && guard.columns === ''
      && !guard.prosecdef && guard.proconfig?.some(value => value === 'search_path=""' || value === 'search_path=')
      && normalize(guard.prosrc) === normalize(expectedBody),
    'PROFILE_BOUNDARY', 'Profile identity guard differs from the reviewed active BEFORE UPDATE invoker trigger.')
  }
  for (const table of migration.tables) {
    const row = (await db.query('select relrowsecurity from pg_class where oid = to_regclass($1)', [`public.${table}`]))[0]
    requireCondition(row?.relrowsecurity, 'SCHEMA_PRIVILEGES', `RLS is disabled for ${table}.`)
    const privileges = await effectiveTablePrivileges(db, table)
    for (const permission of privileges) {
      let expected
      if (table === 'offer_revisions' || permission.role === 'anon') expected = false
      else if (permission.role === 'authenticated') expected = table === 'ai_visibility_workspaces'
        ? ['SELECT', 'INSERT', 'UPDATE', 'DELETE'].includes(permission.privilege) : permission.privilege === 'SELECT'
      else if (table === 'ai_visibility_checks') expected = true
      if (expected !== undefined) requireCondition(permission.allowed === expected,
        'SCHEMA_PRIVILEGES', `Unexpected ${permission.role} ${permission.privilege} privilege on ${table}.`)
    }
    const policies = await db.query(`select polname, polcmd, pg_get_expr(polqual, polrelid) as qualification,
      pg_get_expr(polwithcheck, polrelid) as check_expression,
      array(select rolname from pg_roles where oid = any(polroles) order by rolname) as roles
      from pg_policy where polrelid = to_regclass($1) order by polname`, [`public.${table}`])
    if (table === 'offer_revisions') requireCondition(policies.length === 0, 'SCHEMA_PRIVILEGES', 'Offer history must have no direct client policies.')
    else {
      const policy = policies[0]
      requireCondition(policies.length === 1 && policy.roles.join(',') === 'authenticated'
        && policy.polname === (table === 'ai_visibility_workspaces' ? 'visibility_admin' : 'visibility_checks_admin')
        && policy.polcmd === (table === 'ai_visibility_workspaces' ? '*' : 'r')
        && policy.qualification?.includes('is_admin') && policy.qualification?.includes('auth.uid()')
        && (table !== 'ai_visibility_workspaces' || (policy.check_expression?.includes('is_admin') && policy.check_expression?.includes('auth.uid()'))),
      'SCHEMA_PRIVILEGES', `Unexpected admin RLS policy on ${table}.`)
    }
  }
  if (migration.name === 'offer_revisions') {
    const functions = [...migration.functions, 'public.decide_project_offer(uuid,text)']
    for (const fn of functions) {
      const record = (await db.query(`select prosecdef, proconfig from pg_proc where oid = to_regprocedure($1)`, [fn]))[0]
      requireCondition(record.prosecdef === (fn !== 'public.decide_project_offer(uuid,text)')
        && record.proconfig?.some(value => value === 'search_path=""' || value === 'search_path='),
      'SCHEMA_PRIVILEGES', `Unexpected function security/search path: ${fn}.`)
      for (const role of ROLES) {
        const allowed = (await db.query("select has_function_privilege($1, $2, 'EXECUTE') as allowed", [role, fn]))[0].allowed
        const expected = role === 'authenticated' && !fn.includes('record_offer_revision(') && !fn.includes('pin_agreement_offer_revision(')
        requireCondition(allowed === expected, 'SCHEMA_PRIVILEGES', `Unexpected function privilege: ${role} on ${fn}.`)
      }
    }
    const revision = (await db.query(`select attnotnull, format_type(atttypid, atttypmod) as type,
      pg_get_expr(d.adbin, d.adrelid) as default_value from pg_attribute a
      join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where a.attrelid = 'public.offers'::regclass and a.attname = 'revision'`))[0]
    requireCondition(revision?.attnotnull && revision.type === 'integer' && revision.default_value === '1', 'SCHEMA_CONTRACT', 'offers.revision has an unexpected definition.')
  }
}

// Only catalog definitions and effective permissions enter this fingerprint;
// workspace/offer contents and credentials never leave the database here.
async function schemaFingerprint(db, migration) {
  const result = []
  for (const table of migration.tables) {
    result.push(await db.query('select pg_get_userbyid(relowner) as owner, relrowsecurity, relforcerowsecurity from pg_class where oid=to_regclass($1)', [`public.${table}`]))
    result.push(await db.query(`select a.attname, format_type(a.atttypid,a.atttypmod) as type, a.attnotnull,
      pg_get_expr(d.adbin,d.adrelid) as default_value from pg_attribute a
      left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
      where a.attrelid=to_regclass($1) and a.attnum>0 and not a.attisdropped order by a.attnum`, [`public.${table}`]))
    result.push(await db.query(`select conname, pg_get_constraintdef(oid) as definition from pg_constraint
      where conrelid=to_regclass($1) order by conname`, [`public.${table}`]))
    result.push(await db.query(`select polname, polcmd, polpermissive, pg_get_expr(polqual,polrelid) as qualification,
      pg_get_expr(polwithcheck,polrelid) as check_expression,
      array(select rolname from pg_roles where oid=any(polroles) order by rolname) as roles
      from pg_policy where polrelid=to_regclass($1) order by polname`, [`public.${table}`]))
    result.push(await effectiveTablePrivileges(db, table))
  }
  if (migration.functions.length) {
    for (const fn of [...migration.functions, ...(migration.name === 'offer_revisions' ? ['public.decide_project_offer(uuid,text)'] : [])]) result.push(await db.query(
      'select pg_get_functiondef(oid) as definition, pg_get_userbyid(proowner) as owner from pg_proc where oid=to_regprocedure($1)', [fn]))
    for (const [table, trigger] of migration.triggers) result.push(await db.query(`select pg_get_triggerdef(oid) as definition, tgenabled
      from pg_trigger where tgrelid=to_regclass($1) and tgname=$2`, [`public.${table}`, trigger]))
  }
  if (migration.name === 'offer_revisions') {
    result.push(await db.query(`select conname, pg_get_constraintdef(oid) as definition from pg_constraint
      where conrelid='public.offers'::regclass and conkey @> array[(select attnum from pg_attribute
        where attrelid='public.offers'::regclass and attname='revision')]::smallint[] order by conname`))
  }
  return hash(JSON.stringify(result))
}

export async function preflightRuntime(db) {
  const { history: historyTables, profileBoundary } = await basePreflight(db)
  const audit = await auditRows(db)
  if (!audit.length && historyTables.includes('supabase_migrations.schema_migrations')) {
    const recorded = await db.query('select version from supabase_migrations.schema_migrations where version = any($1::text[])', [MIGRATIONS.map(item => item.version)])
    requireCondition(recorded.length === 0, 'UNTRACKED_SCHEMA', 'A target version is already recorded outside this runner. Reconcile its evidence explicitly; do not adopt or relabel it.')
  }
  for (const migration of MIGRATIONS) {
    const presence = await objectPresence(db, migration)
    const record = audit.find(row => row.version === migration.version)
    if (!record) requireCondition(!presence.any, 'UNTRACKED_SCHEMA', `Objects for ${migration.name} already exist without this runner's audited source hash. Stop; do not overwrite or invent history.`)
    else {
      await verifyAppliedContract(db, migration)
      requireCondition(await schemaFingerprint(db, migration) === record.schema_sha256,
        'SCHEMA_DRIFT', `Audited schema has changed for ${migration.name}; review drift before retrying.`)
    }
  }
  return { project: PROJECT_REF, state: audit.length ? 'already-applied' : 'pending', historyTables, profileBoundary,
    migrations: MIGRATIONS.map(migration => ({ version: migration.version, sha256: migration.sha256, state: audit.length ? 'already-applied' : 'pending' })) }
}

async function dataSnapshot(db, tables) {
  const snapshot = {}
  for (const table of tables) {
    // Every identifier here comes from the fixed lists above, never from input.
    const row = table === 'public.offers' ? "(to_jsonb(t) - 'revision')" : 'to_jsonb(t)'
    snapshot[table] = (await db.query(`select count(*)::text as count,
      md5(coalesce(string_agg(md5(${row}::text), '' order by md5(${row}::text)), '')) as digest from ${table} t`))[0]
  }
  return snapshot
}

const AUDIT_DDL = `
  create schema updro_runtime;
  revoke all on schema updro_runtime from public, anon, authenticated, service_role;
  create table ${AUDIT_TABLE} (
    version text primary key,
    project_ref text not null check (project_ref = '${PROJECT_REF}'),
    source_path text not null,
    source_sha256 text not null check (length(source_sha256) = 64),
    schema_sha256 text not null check (length(schema_sha256) = 64),
    tool_version text not null,
    applied_at timestamptz not null default clock_timestamp(),
    applied_by name not null default current_user,
    preserved_state_sha256 text not null check (length(preserved_state_sha256) = 64)
  );
  revoke all on table ${AUDIT_TABLE} from public, anon, authenticated, service_role;
`

// Adapter contract: transaction(readOnly, callback), query(sql, params) -> rows,
// exec(sql). Production uses postgres.js; regression tests use a real PGlite DB.
export async function runRuntimeMigration(db, action = 'preflight') {
  requireCondition(['preflight', 'dry-run', 'apply'].includes(action), 'ARGUMENT', 'Invalid database action.')
  const migrations = await loadRuntimeMigrations()
  return db.transaction(action !== 'apply', async transaction => {
    await transaction.exec("set local lock_timeout = '5s'; set local statement_timeout = '60s'; set local idle_in_transaction_session_timeout = '60s'; set local search_path = pg_catalog, public; set local row_security = off")
    if (action === 'apply') await transaction.query('select pg_advisory_xact_lock(1870070386, 20261215)')
    const preflight = await preflightRuntime(transaction)
    if (action !== 'apply' || preflight.state === 'already-applied') return { ...preflight, action, wrote: false }
    // Hold write locks only during the atomic change. Short timeouts fail closed
    // rather than waiting indefinitely on an active customer transaction.
    await transaction.exec(`lock table ${[...COMMERCIAL_TABLES, ...preflight.historyTables].join(', ')} in share row exclusive mode`)
    const before = await dataSnapshot(transaction, [...COMMERCIAL_TABLES, ...preflight.historyTables])
    await transaction.exec(AUDIT_DDL)
    const fingerprints = []
    for (const migration of migrations) {
      await transaction.exec(migration.sql)
      await verifyAppliedContract(transaction, migration)
      fingerprints.push(await schemaFingerprint(transaction, migration))
    }
    const after = await dataSnapshot(transaction, [...COMMERCIAL_TABLES, ...preflight.historyTables])
    requireCondition(JSON.stringify(before) === JSON.stringify(after), 'PRESERVED_STATE', 'Existing commercial/customer records or migration history changed. The entire transaction must roll back.')
    for (const [index, migration] of migrations.entries()) await transaction.query(`insert into ${AUDIT_TABLE}
      (version,project_ref,source_path,source_sha256,schema_sha256,tool_version,preserved_state_sha256)
      values ($1,$2,$3,$4,$5,$6,$7)`,
    [migration.version, PROJECT_REF, migration.path, migration.sha256, fingerprints[index], TOOL_VERSION, hash(JSON.stringify(before))])
    await auditRows(transaction)
    return { ...preflight, action, state: 'applied', wrote: true,
      migrations: preflight.migrations.map(migration => ({ ...migration, state: 'applied' })),
      preserved: ['profile records, supplier credits, subscriptions and Stripe fields', 'existing offers and agreements', 'projects and notifications', 'Drizzle and Supabase migration histories'] }
  })
}

export function safeFailure(error) {
  // Never emit postgres errors, connection settings, query strings, parameters,
  // server notices, stacks, or detail/hint fields: they can contain credentials/PII.
  if (error instanceof RuntimeMigrationError) return `${error.code}: ${error.message}`
  const code = typeof error?.code === 'string' && /^[A-Z0-9_]{2,40}$/.test(error.code) ? ` (${error.code})` : ''
  return `Database operation failed${code}. No successful commit is acknowledged. Run read-only preflight before retrying; retain the dedicated audit history.`
}

export async function main(args = process.argv.slice(2), environment = process.env) {
  const action = parseArguments(args)
  const migrations = await loadRuntimeMigrations()
  if (action === 'plan') {
    return { action, project: PROJECT_REF, databaseAccessed: false, atomic: true,
      audit: AUDIT_TABLE, drizzleHistory: 'unchanged; the byte-identical Supabase boundary file is audited separately; 0005 is never executed or marked applied',
      migrations: migrations.map(({ version, path, sha256 }) => ({ version, path, sha256 })) }
  }
  const connection = validateConnectionString(environment.UPDRO_MIGRATION_DATABASE_URL)
  const { default: postgres } = await import('postgres')
  const sql = postgres({ ...connection, ssl: { rejectUnauthorized: true }, max: 1, prepare: false,
    connect_timeout: 10, idle_timeout: 5, max_lifetime: 60, onnotice: () => {}, debug: false,
    connection: { application_name: TOOL_VERSION } })
  try {
    return await runRuntimeMigration({
      transaction: (readOnly, callback) => sql.begin(readOnly ? 'isolation level repeatable read read only' : 'isolation level repeatable read', scoped => callback({
        query: (query, params = []) => scoped.unsafe(query, params),
        exec: query => scoped.unsafe(query).simple(),
      })),
    }, action)
  } finally { await sql.end({ timeout: 5 }) }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(result => process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)).catch(error => {
    process.stderr.write(`${safeFailure(error)}\n`)
    process.exitCode = 1
  })
}
