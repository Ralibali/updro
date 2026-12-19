// @vitest-environment node
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { describe, expect, it, vi } from 'vitest'

const origin = 'https://updro.se'
const source = readFileSync(resolve('public/sw.js'), 'utf8')
const html = (body: string, status = 200) => new Response(body, { status, headers: { 'Content-Type': 'text/html' } })

function worker() {
  type RequestLike = { url: string; method: string; mode: string }
  type EventLike = { request?: RequestLike; respondWith?: (promise: Promise<Response>) => void; waitUntil: (promise: Promise<unknown>) => void }
  const handlers: Record<string, (event: EventLike) => void> = {}
  const stores = new Map<string, Map<string, Response>>()
  const fetch = vi.fn<(request: RequestLike) => Promise<Response>>()
  const key = (request: string | { url: string }) => new URL(typeof request === 'string' ? request : request.url, origin).href
  const getStore = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map())
    return stores.get(name)!
  }
  const put = vi.fn(async (name: string, request: string | { url: string }, response: Response) => { getStore(name).set(key(request), response.clone()) })
  const caches = {
    open: vi.fn(async (name: string) => ({
      put: (request: string | { url: string }, response: Response) => put(name, request, response),
      keys: async () => [...getStore(name).keys()].map(url => ({ url })),
      delete: async (request: string | { url: string }) => getStore(name).delete(key(request)),
      addAll: async (urls: string[]) => { for (const url of urls) getStore(name).set(key(url), html(url)) },
    })),
    keys: async () => [...stores.keys()],
    delete: vi.fn(async (name: string) => stores.delete(name)),
    match: vi.fn(async (request: string | { url: string }) => {
      for (const values of stores.values()) {
        const response = values.get(key(request))
        if (response) return response.clone()
      }
      return undefined
    }),
  }
  runInNewContext(source, {
    self: { location: { origin }, addEventListener: (type: string, handler: (event: EventLike) => void) => { handlers[type] = handler }, clients: { claim: vi.fn() } },
    caches, fetch, URL, Response,
  })

  const seed = (name: string, path: string, body: string) => getStore(name).set(key(path), html(body))
  const dispatch = async (path: string, mode = 'navigate', method = 'GET') => {
    let response: Promise<Response> | undefined
    const pending: Promise<unknown>[] = []
    handlers["fetch"]!({ request: { url: new URL(path, origin).href, mode, method }, respondWith: promise => { response = promise }, waitUntil: promise => { pending.push(promise) } })
    const result = await response
    // Cache writes can enqueue another lifetime promise during a refresh.
    while (pending.length) await Promise.all(pending.splice(0))
    return result
  }
  const activate = async () => {
    let work: Promise<unknown> | undefined
    handlers["activate"]!({ waitUntil: promise => { work = promise } })
    await work
  }
  return { fetch, caches, stores, put, seed, dispatch, activate }
}

describe('offline document and asset delivery', () => {
  it('uses a cached fingerprinted asset without another network request', async () => {
    const w = worker()
    w.seed('updro-v3-static', '/assets/main-fingerprint.js', 'current app')
    const response = await w.dispatch('/assets/main-fingerprint.js', 'cors')
    expect(await response?.text()).toBe('current app')
    expect(w.fetch).not.toHaveBeenCalled()
  })

  it('keeps a cached image usable when its background refresh fails offline', async () => {
    const w = worker()
    w.seed('updro-v3-static', '/images/home/studio-hero.webp', 'cached image')
    w.fetch.mockRejectedValue(new TypeError('Offline'))
    const response = await w.dispatch('/images/home/studio-hero.webp', 'cors')
    expect(await response?.text()).toBe('cached image')
    expect(w.fetch).toHaveBeenCalledOnce()
  })

  it.each(['/dashboard/buyer', '/DASHBOARD/buyer', '/dash%62oard/buyer', '/admin/uppdrag', '/kundportal?token=private', '/aterstall-losenord', '/publicera?beskrivning=private', '/byraer?q=private', '/broken%path'])('never writes a sensitive or malformed navigation to the page cache: %s', async path => {
    const w = worker()
    w.fetch.mockResolvedValue(html('network document'))
    expect(await (await w.dispatch(path))?.text()).toBe('network document')
    expect(w.put).not.toHaveBeenCalled()
  })

  it.each(['/kundportal?token=private', '/DASHBOARD/buyer', '/dash%62oard/buyer', '/broken%path'])('does not expose an old private or malformed cached document while offline: %s', async path => {
    const w = worker()
    w.seed('updro-v3-pages', path, 'private stale document')
    w.seed('updro-v3-static', '/offline.html', 'Du är offline')
    w.fetch.mockRejectedValue(new TypeError('Offline'))
    const response = await w.dispatch(path)
    expect(response?.status).toBe(503)
    expect(await response?.text()).toBe('Du är offline')
  })

  it('keeps a successful public page for offline reading', async () => {
    const w = worker()
    w.fetch.mockResolvedValueOnce(html('public guide')).mockRejectedValue(new TypeError('Offline'))
    await w.dispatch('/seo/pris')
    expect(await (await w.dispatch('/seo/pris'))?.text()).toBe('public guide')
  })

  it.each([404, 500])('does not overwrite a working cached document with HTTP %s', async status => {
    const w = worker()
    w.seed('updro-v3-pages', '/seo/pris', 'public guide')
    w.fetch.mockResolvedValueOnce(html('server error', status)).mockRejectedValue(new TypeError('Offline'))
    expect((await w.dispatch('/seo/pris'))?.status).toBe(status)
    expect(await (await w.dispatch('/seo/pris'))?.text()).toBe('public guide')
  })

  it('returns the network document when cache storage is full', async () => {
    const w = worker()
    w.put.mockRejectedValue(new Error('QuotaExceededError'))
    w.fetch.mockResolvedValue(html('public guide'))
    expect(await (await w.dispatch('/seo/pris'))?.text()).toBe('public guide')
  })

  it('bounds document storage and preserves the offline page', async () => {
    const w = worker()
    w.seed('updro-v3-static', '/offline.html', 'Du är offline')
    w.fetch.mockImplementation(async () => html('public guide'))
    for (let i = 0; i < 35; i++) await w.dispatch('/artiklar/guide-' + i)
    expect(w.stores.get('updro-v3-pages')?.size).toBe(30)
    expect(w.stores.get('updro-v3-static')?.has(origin + '/offline.html')).toBe(true)
  })

  it('cleans up only obsolete Updro caches', async () => {
    const w = worker()
    w.seed('updro-v2-pages', '/', 'old page')
    w.seed('updro-v3-static', '/offline.html', 'offline')
    w.seed('another-app-cache', '/other', 'unrelated')
    await w.activate()
    expect(w.stores.has('updro-v2-pages')).toBe(false)
    expect(w.stores.has('updro-v3-static')).toBe(true)
    expect(w.stores.has('another-app-cache')).toBe(true)
  })

  it('leaves API requests and mutations to the application', async () => {
    const w = worker()
    expect(await w.dispatch('https://example.supabase.co/rest/v1/projects', 'cors')).toBeUndefined()
    expect(await w.dispatch('/api/projects', 'cors', 'POST')).toBeUndefined()
    expect(w.fetch).not.toHaveBeenCalled()
    expect(w.caches.match).not.toHaveBeenCalled()
  })
})
