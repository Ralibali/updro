// @vitest-environment node
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

let compiledHandler: string
beforeAll(async () => {
  const sourceFile = resolve(__dirname, '../../supabase/functions/send-notification-emails/index.ts')
  const source = (await readFile(sourceFile, 'utf8'))
    .replace(/^import \{ createClient \} from [^\n]+$/m, 'const createClient = () => globalThis.__mailerClient')
  const compiled = await build({
    stdin: { contents: source, sourcefile: sourceFile, resolveDir: dirname(sourceFile), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  compiledHandler = Buffer.from(compiled.outputFiles[0]!.text).toString('base64')
}, 30000)

type Call = { table: string; op: string; payload?: unknown; filters: Array<[string, unknown, unknown]> }

// Minimal stand-in for the supabase-js query builder: every chain is recorded
// and resolved by the scenario's `respond` function when awaited.
function fakeClient(respond: (call: Call) => { data?: unknown; error?: unknown; count?: number }) {
  const calls: Call[] = []
  const from = (table: string) => {
    const call: Call = { table, op: 'select', filters: [] }
    const builder: Record<string, unknown> = {}
    const chain = (name: string) => (...args: unknown[]) => {
      if (name === 'select' && call.op === 'select') call.payload = args[0]
      if (['update', 'insert', 'upsert', 'delete'].includes(name)) { call.op = name; call.payload = args[0] }
      if (['eq', 'in', 'lt', 'lte', 'gte', 'not', 'order', 'limit'].includes(name)) call.filters.push([name, args[0], args[1]])
      return builder
    }
    for (const name of ['select', 'update', 'insert', 'upsert', 'delete', 'eq', 'in', 'lt', 'lte', 'gte', 'not', 'order', 'limit']) builder[name] = chain(name)
    builder["maybeSingle"] = () => builder
    builder["then"] = (resolveFn: (value: unknown) => unknown, rejectFn: (reason: unknown) => unknown) => {
      calls.push(call)
      return Promise.resolve(respond(call)).then(resolveFn, rejectFn)
    }
    return builder
  }
  return { calls, client: { from, auth: { getUser: vi.fn(async () => ({ data: { user: null }, error: new Error('no user') })) } } }
}

const queueRows = [
  { id: 'q1', notification_id: 'n1', user_id: 'buyer', type: 'new_offer', attempts: 0 },
  { id: 'q2', notification_id: 'n2', user_id: 'buyer', type: 'project_closed', attempts: 0 },
  { id: 'q3', notification_id: 'n3', user_id: 'agency', type: 'new_message', attempts: 0 },
]
const notifications = [
  { id: 'n1', user_id: 'buyer', type: 'new_offer', title: 'Du har fått en ny offert', message: 'Ny offert på "Webb".', link: '/dashboard/buyer/uppdrag/p1', is_read: false, created_at: '2026-10-31T10:00:00Z' },
  { id: 'n2', user_id: 'buyer', type: 'project_closed', title: 'Ditt uppdrag har fått max antal offerter', message: null, link: '/dashboard/buyer/uppdrag/p1', is_read: false, created_at: '2026-10-31T10:00:01Z' },
  { id: 'n3', user_id: 'agency', type: 'new_message', title: 'Nytt meddelande från Anna', message: 'Hej', link: '/dashboard/supplier/chatt?project=p1&user=buyer', is_read: true, created_at: '2026-10-31T10:00:02Z' },
]

type LookupTable = 'notifications' | 'profiles' | 'supplier_profiles'

function scenario(gatewayOk = true, options: { readFailure?: LookupTable; attempts?: number } = {}) {
  let readFailure: LookupTable | undefined = options.readFailure
  const queue = queueRows.map(row => ({ ...row, attempts: options.attempts ?? row.attempts, status: 'pending', last_error: null as string | null }))
  const { calls, client } = fakeClient(call => {
    if (call.op === 'select' && call.table === readFailure) return { data: null, error: { message: 'Temporary database read failure' } }
    if (call.table === 'notification_email_queue' && call.op === 'select') {
      return { data: queue.filter(row => row.status === 'pending' && row.attempts < 5).map(row => ({ ...row })), error: null }
    }
    if (call.table === 'notification_email_queue' && call.op === 'update') {
      const ids = call.filters.find(([name]) => name === 'in')?.[2] as string[]
      // These scenarios contain no stale 'sending' rows for the recovery pass.
      if (!ids) return { data: [], error: null }
      const expectedStatus = call.filters.find(([name, key]) => name === 'eq' && key === 'status')?.[2]
      const changed = queue.filter(row => ids.includes(row.id) && (!expectedStatus || row.status === expectedStatus))
      changed.forEach(row => Object.assign(row, call.payload))
      return { data: changed.map(row => ({ id: row.id })), error: null }
    }
    if (call.table === 'notifications') return { data: notifications, error: null }
    if (call.table === 'profiles') return { data: [
      { id: 'buyer', email: 'anna@example.test', full_name: 'Anna Svensson', role: 'buyer' },
      { id: 'agency', email: 'owner@example.test', full_name: 'Bo', role: 'supplier' },
    ], error: null }
    if (call.table === 'supplier_profiles') return { data: [{ id: 'agency', contact_email: 'sales@agency.test', contact_name: 'Bo' }], error: null }
    return { data: null, error: null }
  })
  vi.stubGlobal('__mailerClient', client)
  vi.stubGlobal('fetch', vi.fn(async () => gatewayOk
    ? new Response('{"id":"mail"}', { status: 200 })
    : new Response('rate limited', { status: 429 })))
  return { calls, queue, setReadFailure: (table?: LookupTable) => { readFailure = table } }
}

async function loadHandler() {
  let handler: (request: Request) => Promise<Response>
  vi.stubGlobal('Deno', {
    serve: (callback: typeof handler) => { handler = callback },
    env: { get: (key: string) => ({
      SUPABASE_URL: 'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY: 'service',
      LEAD_ALERT_CRON_SECRET: 'cron-secret', LOVABLE_API_KEY: 'lovable', RESEND_API_KEY: 'resend',
    })[key] },
  })
  await import(/* @vite-ignore */ `data:text/javascript;base64,${compiledHandler}#${Math.random()}`)
  return (headers: Record<string, string> = { 'x-cron-secret': 'cron-secret' }) =>
    handler(new Request('https://local.invalid/send-notification-emails', { method: 'POST', headers }))
}

const statusUpdates = (calls: Call[]) => calls
  .filter(call => call.table === 'notification_email_queue' && call.op === 'update')
  .map(call => ({ status: (call.payload as { status: string }).status, error: (call.payload as { last_error?: string }).last_error, ids: call.filters.find(([name]) => name === 'in')?.[2] }))

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('refuses callers without a cron secret or admin session', async () => {
  scenario()
  const run = await loadHandler()
  expect((await run({})).status).toBe(401)
  expect(fetch).not.toHaveBeenCalled()
})

it('sends one digest per person and skips chat notices already read in the app', async () => {
  const { calls } = scenario()
  const run = await loadHandler()
  const response = await run()
  expect(await response.json()).toMatchObject({ ok: true, processed: 3, sent: 2, skipped: 1, failed: 0 })

  expect(fetch).toHaveBeenCalledTimes(1)
  const body = JSON.parse((vi.mocked(fetch).mock.calls[0]![1] as RequestInit).body as string)
  expect(body.to).toEqual(['anna@example.test'])
  expect(body.subject).toBe('Du har två nya händelser på Updro')
  expect(body.text).toContain('https://updro.se/dashboard/buyer/uppdrag/p1')

  // Rows stuck in 'sending' after their last attempt are failed, not retried forever.
  const recovery = calls.filter(call => call.table === 'notification_email_queue' && call.op === 'update'
    && (call.payload as { status: string }).status === 'failed')
  expect(recovery).toHaveLength(1)
  expect(recovery[0]!.filters).toContainEqual(['gte', 'attempts', 5])

  const updates = statusUpdates(calls)
  expect(updates).toContainEqual({ status: 'skipped', error: 'read_in_app', ids: ['q3'] })
  expect(updates).toContainEqual(expect.objectContaining({ status: 'sent', ids: ['q1', 'q2'] }))
})

it('puts rows back in the queue when the e-mail gateway fails', async () => {
  const { calls } = scenario(false)
  const run = await loadHandler()
  expect(await (await run()).json()).toMatchObject({ sent: 0, failed: 2 })
  const retried = statusUpdates(calls).filter(update => update.status === 'pending' && update.error?.startsWith('gateway_429'))
  expect(retried.map(update => update.ids)).toEqual([['q1'], ['q2']])
})

it.each<LookupTable>(['notifications', 'profiles', 'supplier_profiles'])('retries a failed %s lookup without treating it as missing data or sending duplicate mail', async table => {
  const { calls, queue, setReadFailure } = scenario(true, { readFailure: table })
  const run = await loadHandler()

  const failedResponse = await run()
  expect(failedResponse.status).toBe(500)
  expect(await failedResponse.json()).toMatchObject({ processed: 3, sent: 0, failed: 3, skipped: 0 })
  expect(fetch).not.toHaveBeenCalled()
  expect(queue.map(row => ({ status: row.status, attempts: row.attempts, error: row.last_error }))).toEqual([
    { status: 'pending', attempts: 1, error: `${table}_read_failed` },
    { status: 'pending', attempts: 1, error: `${table}_read_failed` },
    { status: 'pending', attempts: 1, error: `${table}_read_failed` },
  ])
  expect(statusUpdates(calls).some(update => update.status === 'skipped')).toBe(false)
  expect(calls).toContainEqual(expect.objectContaining({ table: 'edge_function_logs', op: 'insert', payload: expect.objectContaining({ status_code: 500, ok: false }) }))

  setReadFailure()
  expect(await (await run()).json()).toMatchObject({ processed: 3, sent: 2, skipped: 1, failed: 0 })
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(queue.map(row => row.status)).toEqual(['sent', 'sent', 'skipped'])

  expect(await (await run()).json()).toMatchObject({ processed: 0, sent: 0, skipped: 0, failed: 0 })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('marks exhausted lookup retries as failed instead of skipping or retrying them forever', async () => {
  const { queue, setReadFailure } = scenario(true, { readFailure: 'profiles', attempts: 4 })
  const run = await loadHandler()

  expect((await run()).status).toBe(500)
  expect(queue.every(row => row.status === 'failed' && row.attempts === 5 && row.last_error === 'profiles_read_failed')).toBe(true)
  expect(fetch).not.toHaveBeenCalled()

  setReadFailure()
  expect(await (await run()).json()).toMatchObject({ processed: 0, sent: 0, skipped: 0, failed: 0 })
  expect(fetch).not.toHaveBeenCalled()
})
