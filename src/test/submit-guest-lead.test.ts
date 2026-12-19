// @vitest-environment node
import { afterEach, beforeAll, expect, it, vi } from 'vitest'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

let compiledHandler: string
beforeAll(async () => {
  const sourceFile = resolve(__dirname, '../../supabase/functions/submit-guest-lead/index.ts')
  const source = (await readFile(sourceFile, 'utf8'))
    .replace(/^import \{ createClient \} from [^\n]+;/m, 'const createClient = () => globalThis.__guestClient;')
  const compiled = await build({
    stdin: { contents: source, sourcefile: sourceFile, resolveDir: dirname(sourceFile), loader: 'ts' },
    bundle: true, write: false, format: 'esm', platform: 'node', logLevel: 'silent',
  })
  compiledHandler = Buffer.from(compiled.outputFiles[0]!.text).toString('base64')
}, 30000)

// Run the production handler with local database doubles. Block all email/network requests.
type GuestFixture = {
  email?: (to: string) => Promise<Response>
  failedTable?: string
  failCommit?: boolean
}

async function guestHandler(fixture: GuestFixture = {}) {
  const rpc = vi.fn(async (name: string) => {
    if (name === 'create_guest_project' && fixture.failCommit) return { data: null, error: new Error('Database unavailable') }
    return { data: name === 'create_guest_project' ? [{ lead_id: 'lead', project_id: 'project' }] : true, error: null }
  })
  const from = vi.fn((table: string) => {
    const query = {
      select: () => query, eq: () => query, gte: () => query, insert: () => query,
      upsert: () => query, abortSignal: () => query,
      then: (resolveQuery: (result: unknown) => void, rejectQuery: (error: Error) => void) => {
        if (table === fixture.failedTable) return rejectQuery(new Error('Connection interrupted'))
        resolveQuery({ count: 0, data: table === 'profiles' ? [{ id: 'admin' }] : [], error: null })
      },
    }
    return query
  })
  vi.stubGlobal('__guestClient', { rpc, from })
  const delivery = vi.fn(async (_url: string, init: RequestInit) => {
    if (!fixture.email) throw new Error('Network forbidden in this test')
    return fixture.email(JSON.parse(String(init.body)).to[0])
  })
  vi.stubGlobal('fetch', delivery)
  let handler: (request: Request) => Promise<Response>
  const env: Record<string, string> = { SUPABASE_URL: 'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY: 'test-service' }
  if (fixture.email) Object.assign(env, { LOVABLE_API_KEY: 'test', RESEND_API_KEY: 'test' })
  vi.stubGlobal('Deno', { serve: (callback: typeof handler) => { handler = callback }, env: { get: (key: string) => env[key] } })
  vi.spyOn(console, 'log').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await import(/* @vite-ignore */ `data:text/javascript;base64,${compiledHandler}#${Math.random()}`)
  return { rpc, delivery, from, submit: (category: string, extra = {}) => handler(new Request('https://local.invalid/submit-guest-lead', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category, email: 'test@example.test', title: 'Google Ads campaign', description: 'Help with Google Ads for our store.', budget_range: 'unknown', start_time: 'flexible', ...extra }),
  })) }
}

afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

it('persists a Google Ads brief without silently changing its category', async () => {
  const { rpc, submit } = await guestHandler()
  const response = await submit('Google Ads')
  expect(response.status).toBe(201)
  expect(await response.json()).toMatchObject({ success: true, project_id: 'project' })
  expect(rpc).toHaveBeenCalledWith('create_guest_project', expect.objectContaining({ p_category: 'Google Ads' }))
  expect(fetch).not.toHaveBeenCalled()
})

it('rejects an unknown category instead of falling back to digital marketing', async () => {
  const { rpc, submit } = await guestHandler()
  expect((await submit('Unknown category')).status).toBe(400)
  expect(rpc).not.toHaveBeenCalled()
})

it.each(['test@example.test', 'info@auroramedia.se'])('returns the saved project if delivery to %s fails', async failedRecipient => {
  const email = vi.fn(async (to: string) => {
    if (to === failedRecipient) throw new Error('Gateway connection interrupted')
    return new Response(null, { status: 202 })
  })
  const { submit, rpc } = await guestHandler({ email })
  const response = await submit('Google Ads')
  expect(response.status).toBe(201)
  expect(await response.json()).toMatchObject({ lead_id: 'lead', project_id: 'project', email_sent: failedRecipient !== 'test@example.test' })
  expect(email).toHaveBeenCalledTimes(2)
  expect(rpc.mock.calls.filter(([name]) => name === 'create_guest_project')).toHaveLength(1)
})

it.each(['newsletter_subscribers', 'project_attribution', 'profiles', 'notifications'])('preserves the receipt and email attempts when %s is unavailable', async failedTable => {
  const { submit, from, delivery } = await guestHandler({ failedTable, email: async () => new Response(null, { status: 202 }) })
  const response = await submit('Google Ads', { newsletter_opt_in: true, first_touch: { source: 'test' } })
  expect(from).toHaveBeenCalledWith(failedTable)
  expect(response.status).toBe(201)
  expect(await response.json()).toMatchObject({ project_id: 'project', email_sent: true })
  expect(delivery).toHaveBeenCalledTimes(2)
})

it('only confirms a committed project', async () => {
  const { submit, delivery } = await guestHandler({ failCommit: true })
  const response = await submit('Google Ads')
  expect(response.status).toBe(500)
  expect(await response.json()).not.toHaveProperty('project_id')
  expect(delivery).not.toHaveBeenCalled()
})
