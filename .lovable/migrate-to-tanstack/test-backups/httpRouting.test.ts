// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { preview, type PreviewServer } from 'vite'
import ts from 'typescript'
import { canonicalRouting } from '../../build/canonicalRouting'
import { privateEntries } from '../lib/privateSeo'
import { config as vercelConfig } from '../../vercel'
import { publicRouteDecision } from '../../server/publicRouting'
import middleware from '../../middleware'

const id = '0b1cffc4-5c66-4a46-831d-31ff1976923a'
const requested: URL[] = []
const publicFetch = vi.fn(async (input: string | URL | Request) => {
  const url = new URL(String(input))
  requested.push(url)
  const slug = url.searchParams.get('slug')?.replace(/^eq\./, '')
  if (slug === 'backend-fails') throw new TypeError('fetch failed')
  if (slug === 'bad-response') return Response.json({ error: 'unexpected object' })
  if (slug === 'new-cms-article') return Response.json([{ slug, h1: 'Ny artikel', status: 'published', published_date: '2026-12-14' }])
  if (['new-agency', 'söder-byrå-123abc', 'göteborgs-byrå-abcdef', 'a'.repeat(71) + '--123abc'].includes(slug || '')) return Response.json([{ slug, company_name: 'Ny byrå' }])
  return Response.json([])
}) as typeof fetch

let server: PreviewServer
let directory: string
let origin: string
const get = (path: string, method = 'GET') => fetch(new URL(path, origin), { method, redirect: 'manual' })

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'updro-http-'))
  const documents: Record<string, string> = {
    '/index.html': '<h1>Updro</h1>',
    '/404.html': '<h1>Sidan hittades inte</h1>',
    '/app.html': (await readFile(new URL('../../app.html', import.meta.url), 'utf8')).replace('/src/main.tsx', '/assets/app.js'),
    '/assets/app.js': 'window.updroAppLoaded = true;',
    '/seo/pris/index.html': '<h1>SEO-pris</h1>',
    '/byraer/stockholm/index.html': '<h1>Byråer i Stockholm</h1>',
    '/byraer/stockholm/seo/index.html': '<h1>SEO i Stockholm</h1>',
    '/artiklar/vad-kostar-en-hemsida-2026/index.html': '<h1>Redaktionell artikel</h1>',
    // A previous build is not permission to serve a now unpublished profile/article.
    '/byra/unpublished-agency/index.html': '<h1>Gammal byråprofil</h1>',
    '/byra/göteborgs-byrå-abcdef/index.html': '<h1>Göteborgs byrå – statisk profil</h1>',
    '/artiklar/unpublished-article/index.html': '<h1>Gammal artikel</h1>',
    ...Object.fromEntries(privateEntries.map(page => [`${page.path}/index.html`, `<h1>${page.h1}</h1>`])),
  }
  for (const [path, content] of Object.entries(documents)) {
    const file = join(directory, 'dist', path)
    await mkdir(join(file, '..'), { recursive: true })
    await writeFile(file, content)
  }
  server = await preview({
    configFile: false,
    root: directory,
    logLevel: 'silent',
    plugins: [canonicalRouting({ origin: 'https://public.example', key: 'public-anon-key', fetcher: publicFetch })],
    preview: { host: '127.0.0.1', port: 0 },
  })
  const address = server.httpServer.address()
  if (!address || typeof address === 'string') throw new Error('No preview port')
  origin = `http://127.0.0.1:${address.port}`
})

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()))
  await rm(directory, { recursive: true, force: true })
})

describe('HTTP routing in the actual Vite preview server', () => {
  it.each([
    '/', '/seo/pris', '/byraer/stockholm', '/byraer/stockholm/seo',
    '/artiklar/vad-kostar-en-hemsida-2026', '/logga-in', '/bekrafta-epost',
    '/dashboard', '/admin/anvandare', `/admin/anvandare/${id}`,
    '/dashboard/buyer/chatt', `/dashboard/buyer/uppdrag/${id}`,
    '/dashboard/supplier/fakturering', `/dashboard/supplier/uppdrag/${id}`,
    '/publicera/seo', '/publicera/apputveckling',
  ])('serves a real entry point: %s', async path => {
    for (const method of ['GET', 'HEAD']) expect((await get(path, method)).status).toBe(200)
  })

  it.each([
    '/sidan-finns-inte', '/seo/sidan-finns-inte', '/artiklar/sidan-finns-inte',
    '/byra/sidan-finns-inte', '/byraer/sidan-finns-inte', '/byra/unpublished-agency',
    '/artiklar/unpublished-article', '/byra/test-test-bd4758',
    '/admin/sidan-finns-inte', '/admin/anvandare/not-a-uuid',
    '/dashboard/buyer/sidan-finns-inte', '/dashboard/supplier/uppdrag/not-a-uuid',
    '/publicera/sidan-finns-inte', '/byra/a/b', '/assets/missing.js',
  ])('returns a server 404 without a SPA fallback: %s', async path => {
    const response = await get(path)
    expect(response.status).toBe(404)
    expect(await response.text()).toContain('Sidan hittades inte')
    const head = await get(path, 'HEAD')
    expect(head.status).toBe(404)
    expect(await head.text()).toBe('')
  })

  it.each(['/byra/new-agency', '/byra/s%C3%B6der-byr%C3%A5-123abc', `/byra/${'a'.repeat(71)}--123abc`, '/artiklar/new-cms-article'])('allows public content created after the build: %s', async path => {
    const response = await get(path)
    expect(response.status).toBe(200)
    expect(response.headers.get('x-robots-tag') || '').not.toContain('noindex')
    expect(response.headers.get('link')).toBe(`<https://updro.se${path}>; rel="canonical"`)
    const body = await response.text()
    expect(body).toContain('id="root"')
    expect(body).not.toMatch(/<meta[^>]+(?:name="robots"[^>]+content="[^"]*noindex|content="[^"]*noindex[^>]+name="robots")/i)
    expect((await get(path, 'HEAD')).status).toBe(200)
  })

  it('uses the public API filter and minimal fields without forwarding visitor credentials', async () => {
    await get('/artiklar/new-cms-article')
    const request = requested.at(-1)!
    expect(request.pathname).toBe('/rest/v1/articles')
    expect(request.searchParams.get('status')).toBe('eq.published')
    expect(request.searchParams.get('limit')).toBe('2')
    expect(request.searchParams.get('select')).toBe('slug,status,h1,published_date')
    const options = vi.mocked(publicFetch).mock.calls.at(-1)![1]!
    expect(options.headers).toEqual({ apikey: 'public-anon-key', Authorization: 'Bearer public-anon-key' })
    expect(options.signal).toBeInstanceOf(AbortSignal)
  })

  it('serves an already prerendered Swedish profile from its actual filesystem path', async () => {
    const response = await get('/byra/g%C3%B6teborgs-byr%C3%A5-abcdef')
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('Göteborgs byrå – statisk profil')
  })

  it.each(['/byra/backend-fails', '/artiklar/bad-response'])('reports upstream failure as retryable 503: %s', async path => {
    const response = await get(path)
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('60')
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toBeNull()
    expect(await response.text()).not.toContain('Sidan hittades inte')
  })

  it.each([
    ['/stader/stockholm/?utm_source=test', '/byraer/stockholm?utm_source=test'],
    ['/guider/vad-kostar-en-hemsida-2026?source=test', '/artiklar/vad-kostar-en-hemsida-2026?source=test'],
    ['/seo/pris/?x=1', '/seo/pris?x=1'],
    ['/byraer/new-agency?x=1', '/byra/new-agency?x=1'],
  ])('keeps canonical redirects and query strings: %s', async (path, target) => {
    const response = await get(path)
    expect(response.status).toBe(301)
    expect(new URL(response.headers.get('location')!, origin).href).toBe(origin + target)
  })

  it('serves assets as assets and keeps private entry points noindex', async () => {
    const asset = await get('/assets/app.js')
    expect(asset.status).toBe(200)
    expect(asset.headers.get('content-type')).toMatch(/javascript/)
    expect(await asset.text()).toContain('updroAppLoaded')
    expect((await get(`/dashboard/buyer/uppdrag/${id}`)).headers.get('x-robots-tag')).toBe('noindex')
  })
})

describe('Vercel middleware and route coverage', () => {
  it('executes the deployed middleware with real status responses', async () => {
    vi.stubGlobal('fetch', publicFetch)
    try {
      const missing = await middleware(new Request('https://updro.se/byra/test-test-bd4758'))
      expect(missing.status).toBe(404)
      expect(await missing.text()).toContain('Sidan hittades inte')
      expect((await middleware(new Request('https://updro.se/byra/new-agency'))).headers.get('x-middleware-next')).toBe('1')
      expect((await middleware(new Request('https://updro.se/byra/backend-fails', { method: 'HEAD' }))).status).toBe(503)
      expect((await middleware(new Request('https://updro.se/byra/new-agency', { method: 'POST' }))).status).toBe(405)
    } finally { vi.unstubAllGlobals() }
  })

  it('rejects invalid slugs and the exact QA profile before making a data request', async () => {
    const fetcher = vi.fn()
    const data = { origin: 'https://public.example', key: 'public-key', fetcher }
    for (const slug of ['test-test-bd4758', '%2fhidden', 'a'.repeat(181), 'bad.slug']) {
      expect(await publicRouteDecision(`/byra/${slug}`, data)).toEqual({ kind: 'error', status: 404 })
    }
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('keeps every current private React route directly reachable in the Vercel configuration', async () => {
    const source = ts.createSourceFile('App.tsx', await readFile(new URL('../App.tsx', import.meta.url), 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
    const paths = new Set<string>()
    const visit = (node: ts.Node, parentPath = '') => {
      const element = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : null
      let routePath = parentPath
      if (element?.tagName.getText(source) === 'Route') {
        const path = element.attributes.properties.find(attribute => ts.isJsxAttribute(attribute) && attribute.name.getText(source) === 'path') as ts.JsxAttribute | undefined
        if (path?.initializer && ts.isStringLiteral(path.initializer)) {
          routePath = path.initializer.text.startsWith('/') ? path.initializer.text : parentPath + '/' + path.initializer.text
          if (/^\/(admin|dashboard)(\/|$)/.test(routePath)) paths.add(routePath.replace(':id', id))
        }
      }
      ts.forEachChild(node, child => visit(child, routePath))
    }
    visit(source)
    expect(paths.size).toBeGreaterThan(30)
    for (const path of paths) {
      expect(privateEntries.some(page => page.path === path)
        || vercelConfig.rewrites.some(rule => new RegExp(`^${rule.source}$`).test(path)), path).toBe(true)
    }
  })
})
