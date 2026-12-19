// @vitest-environment node
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

let compiledHandler: string
beforeAll(async () => {
  const sourceFile = resolve(__dirname, '../../supabase/functions/send-guest-offer-emails/index.ts')
  const source = (await readFile(sourceFile, 'utf8'))
    .replace(/^import \{ createClient \} from [^\n]+$/m, 'const createClient = () => globalThis.__guestMailerClient')
  const compiled = await build({
    stdin: { contents: source, sourcefile: sourceFile, resolveDir: dirname(sourceFile), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  compiledHandler = Buffer.from(compiled.outputFiles[0]!.text).toString('base64')
}, 30000)

type LookupTable = 'guest_leads' | 'projects' | 'offers'
type Call = { table: string; op: string; payload?: unknown; filters: Array<[string, unknown, unknown]> }
type ScenarioOptions = {
  readFailure?: LookupTable | undefined
  missing?: 'guest_leads' | 'projects'
  registeredBuyer?: boolean
  attempts?: number
  gatewayOk?: boolean
}

function scenario(options: ScenarioOptions = {}) {
  const settings = { gatewayOk: true, ...options }
  const calls: Call[] = []
  const row = {
    id: 'queue-one', offer_id: 'offer-one', project_id: 'project-one', guest_lead_id: 'guest-one',
    attempts: settings.attempts ?? 0, status: 'pending', last_error: null as string | null,
  }
  const respond = (call: Call) => {
    if (call.op === 'select' && call.table === settings.readFailure) return { data: null, error: { message: 'Temporary database read failure' } }
    if (call.table === 'guest_offer_email_queue' && call.op === 'select') {
      return { data: row.status === 'pending' && row.attempts < 5 ? [{ ...row }] : [], error: null }
    }
    if (call.table === 'guest_offer_email_queue' && call.op === 'update') {
      const id = call.filters.find(([name, key]) => name === 'eq' && key === 'id')?.[2]
      // This fixture has no stale 'sending' row for the recovery pass.
      if (id !== row.id) return { data: [], error: null }
      const expectedStatus = call.filters.find(([name, key]) => name === 'eq' && key === 'status')?.[2]
      if (expectedStatus && row.status !== expectedStatus) return { data: [], error: null }
      Object.assign(row, call.payload)
      return { data: [{ id: row.id }], error: null }
    }
    if (call.table === 'guest_leads') return {
      data: settings.missing === 'guest_leads' ? null : { email: 'alex+guest@example.test', full_name: 'Alex' }, error: null,
    }
    if (call.table === 'projects') return {
      data: settings.missing === 'projects' ? null : {
        id: row.project_id, title: 'En ny webbplats', buyer_id: settings.registeredBuyer ? 'registered-buyer' : null, max_offers: 3,
      }, error: null,
    }
    if (call.table === 'offers') return { data: null, count: 2, error: null }
    return { data: null, error: null }
  }
  const from = (table: string) => {
    const call: Call = { table, op: 'select', filters: [] }
    const builder: Record<string, unknown> = {}
    const chain = (name: string) => (...args: unknown[]) => {
      if (name === 'select' && call.op === 'select') call.payload = args[0]
      if (name === 'update' || name === 'insert') { call.op = name; call.payload = args[0] }
      if (['eq', 'lt', 'gte', 'order', 'limit'].includes(name)) call.filters.push([name, args[0], args[1]])
      return builder
    }
    for (const name of ['select', 'update', 'insert', 'eq', 'lt', 'gte', 'order', 'limit']) builder[name] = chain(name)
    builder["maybeSingle"] = () => builder
    builder["then"] = (resolveFn: (value: unknown) => unknown, rejectFn: (reason: unknown) => unknown) => {
      calls.push(call)
      return Promise.resolve(respond(call)).then(resolveFn, rejectFn)
    }
    return builder
  }
  vi.stubGlobal('__guestMailerClient', { from })
  vi.stubGlobal('fetch', vi.fn(async () => settings.gatewayOk
    ? new Response('{"id":"mail"}', { status: 200 })
    : new Response('rate limited', { status: 429 })))
  return { calls, row, settings }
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
    handler(new Request('https://local.invalid/send-guest-offer-emails', { method: 'POST', headers }))
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('does not access the queue or send mail without a valid cron secret', async () => {
  const { calls } = scenario()
  const run = await loadHandler()
  expect((await run({})).status).toBe(401)
  expect(calls).toHaveLength(0)
  expect(fetch).not.toHaveBeenCalled()
})

it('sends a claimed guest offer once with the registration link and actual offer count', async () => {
  const { row } = scenario()
  const run = await loadHandler()
  expect(await (await run()).json()).toMatchObject({ ok: true, processed: 1, sent: 1, failed: 0, skipped: 0 })
  expect(row.status).toBe('sent')
  expect(fetch).toHaveBeenCalledTimes(1)
  const body = JSON.parse((vi.mocked(fetch).mock.calls[0]![1] as RequestInit).body as string)
  expect(body.to).toEqual(['alex+guest@example.test'])
  expect(body.text).toContain('två av högst tre offerter')
  expect(body.text).toContain('https://updro.se/registrera?email=alex%2Bguest%40example.test&project=project-one')

  expect(await (await run()).json()).toMatchObject({ processed: 0, sent: 0 })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it.each<LookupTable>(['guest_leads', 'projects', 'offers'])('retries a failed %s read before sending and delivers once after recovery', async table => {
  const { calls, row, settings } = scenario({ readFailure: table })
  const run = await loadHandler()

  const failedResponse = await run()
  expect(failedResponse.status).toBe(500)
  expect(await failedResponse.json()).toMatchObject({ ok: false, sent: 0, failed: 1, skipped: 0 })
  expect(row).toMatchObject({ status: 'pending', attempts: 1, last_error: `${table}_read_failed` })
  expect(fetch).not.toHaveBeenCalled()
  expect(calls).toContainEqual(expect.objectContaining({ table: 'edge_function_logs', op: 'insert', payload: expect.objectContaining({ status_code: 500, ok: false }) }))

  settings.readFailure = undefined
  expect(await (await run()).json()).toMatchObject({ ok: true, processed: 1, sent: 1, failed: 0, skipped: 0 })
  expect(row.status).toBe('sent')
  expect(fetch).toHaveBeenCalledTimes(1)

  expect(await (await run()).json()).toMatchObject({ processed: 0, sent: 0 })
  expect(fetch).toHaveBeenCalledTimes(1)
})

it('records an exhausted read failure for investigation instead of silently skipping it', async () => {
  const { row, settings } = scenario({ readFailure: 'projects', attempts: 4 })
  const run = await loadHandler()
  expect((await run()).status).toBe(500)
  expect(row).toMatchObject({ status: 'failed', attempts: 5, last_error: 'projects_read_failed' })
  expect(fetch).not.toHaveBeenCalled()

  settings.readFailure = undefined
  expect(await (await run()).json()).toMatchObject({ processed: 0, sent: 0 })
  expect(fetch).not.toHaveBeenCalled()
})

it.each([
  { options: { missing: 'guest_leads' } as ScenarioOptions, reason: 'lead_or_project_missing' },
  { options: { missing: 'projects' } as ScenarioOptions, reason: 'lead_or_project_missing' },
  { options: { registeredBuyer: true }, reason: 'project_now_has_registered_buyer' },
])('preserves a legitimate skip after a successful lookup: $reason', async ({ options, reason }) => {
  const { row } = scenario(options)
  const run = await loadHandler()
  expect(await (await run()).json()).toMatchObject({ ok: true, sent: 0, failed: 0, skipped: 1 })
  expect(row).toMatchObject({ status: 'skipped', last_error: reason })
  expect(fetch).not.toHaveBeenCalled()
})

it('keeps a failed gateway attempt retryable', async () => {
  const { row, settings } = scenario({ gatewayOk: false })
  const run = await loadHandler()
  expect(await (await run()).json()).toMatchObject({ sent: 0, failed: 1, skipped: 0 })
  expect(row.status).toBe('pending')
  expect(row.last_error).toContain('gateway_429')

  settings.gatewayOk = true
  expect(await (await run()).json()).toMatchObject({ sent: 1, failed: 0, skipped: 0 })
  expect(row.status).toBe('sent')
  expect(fetch).toHaveBeenCalledTimes(2)
})
