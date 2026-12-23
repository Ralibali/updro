// Run against a deployed origin to verify the HTTP response before React starts.
import { randomUUID } from 'node:crypto'
import { JSDOM } from 'jsdom'

const origin = new URL(process.argv[2] || 'https://updro.se').origin
const missing = `sidan-saknas-${randomUUID()}`
const privateId = randomUUID()
const pages = [
  ['/', 200],
  ['/seo/pris', 200],
  ['/byraer/stockholm/seo', 200],
  ['/byraer/malmo', 200],
  ['/basta-webbyran', 200],
  ['/artiklar/vad-kostar-en-hemsida-2026', 200],
  ['/publicera', 200],
  ['/logga-in', 200],
  ['/bekrafta-epost', 200],
  ['/byra/aurora-media-ab', 200],
  ['/publicera/seo', 200, { app: true }],
  ['/dashboard', 200, { private: true }],
  ['/admin/anvandare', 200, { private: true }],
  [`/admin/anvandare/${privateId}`, 200, { private: true }],
  [`/dashboard/buyer/uppdrag/${privateId}`, 200, { private: true }],
  ['/dashboard/supplier/fakturering', 200, { private: true }],
  [`/${missing}`, 404],
  [`/seo/${missing}`, 404],
  [`/artiklar/${missing}`, 404],
  [`/byra/${missing}`, 404],
  [`/byraer/${missing}`, 404],
  ['/byra/test-test-bd4758', 404],
  // An unknown service still leads to the form.
  [`/publicera/${missing}`, 301, { location: '/publicera' }],
  [`/admin/${missing}`, 404],
  [`/dashboard/buyer/${missing}`, 404],
  // The account pages check the id after sign-in, so the server only keeps them out of search.
  ['/dashboard/supplier/uppdrag/not-a-uuid', 200, { private: true }],
  [`/assets/${missing}.js`, 404],
  ['/stader/stockholm/?utm_source=routing-check', 301, { location: '/byraer/stockholm?utm_source=routing-check' }],
  ['/guider/vad-kostar-en-hemsida-2026?source=routing-check', 301, { location: '/artiklar/vad-kostar-en-hemsida-2026?source=routing-check' }],
  ['/seo/pris/?source=routing-check', 301, { location: '/seo/pris?source=routing-check' }],
  ['/byraer/aurora-media-ab?source=routing-check', 301, { location: '/byra/aurora-media-ab?source=routing-check' }],
  ['/webbutveckling/goteborg?source=routing-check', 301, { location: '/byraer/goteborg/webbutveckling?source=routing-check' }],
  ['/seo-byra-malmo', 301, { location: '/byraer/malmo/seo' }],
  ['/priser/seo', 301, { location: '/seo/pris' }],
  ['/byraer/kategori/webb', 301, { location: '/byraer/kategori/webbutveckling' }],
]
const assets = new Set()

for (const [path, expected, options = {}] of pages) {
  const results = await Promise.all(['GET', 'HEAD'].map(async method => {
    try {
      const asset = path.startsWith('/assets/')
      const response = await fetch(new URL(path, origin), {
        method,
        redirect: 'manual',
        headers: { Accept: asset ? '*/*' : 'text/html' },
        signal: AbortSignal.timeout(15000),
      })
      const body = await response.text()
      if (response.status !== expected) throw new Error(`HTTP ${response.status}, väntade ${expected}`)
      if (method === 'HEAD' && body) throw new Error('HEAD returnerade en svarskropp')
      if (options.location) {
        const target = new URL(response.headers.get('location') || '', origin)
        if (target.pathname + target.search !== options.location) throw new Error('301 leder till fel adress eller tappar query')
      }
      if (method === 'GET' && !asset && expected !== 301) {
        if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('HTML saknas')
        const document = new JSDOM(body).window.document
        if (expected === 404 && !/404|sidan hittades inte/i.test(document.querySelector('h1')?.textContent || '')) {
          throw new Error('svensk felsida saknas i serverns HTML')
        }
        if (expected === 200 && options.private) {
          const robots = [response.headers.get('x-robots-tag'), document.querySelector('meta[name="robots"]')?.getAttribute('content')].join(' ')
          if (!robots.includes('noindex')) throw new Error('privat ingång saknar noindex')
        } else if (expected === 200 && !options.app) {
          const href = document.querySelector('link[rel="canonical"]')?.getAttribute('href')
            || response.headers.get('link')?.match(/<([^>]+)>;\s*rel="?canonical"?/i)?.[1]
          if (!href || new URL(href, origin).pathname !== new URL(path, origin).pathname) throw new Error('sidans canonical pekar på fel adress')
        }
        if (expected === 200 && options.app && !document.querySelector('textarea')) throw new Error('formuläret saknas i serverns HTML')
        if (path === '/') {
          for (const script of document.querySelectorAll('script[src]')) {
            const src = script.getAttribute('src')
            if (src?.startsWith('/assets/')) assets.add(src)
          }
        }
      }
      return `${method} ${path} → ${expected}`
    } catch (error) {
      process.exitCode = 1
      return `${method} ${path} → ${error.message}`
    }
  }))
  for (const result of results) console.log(result)
}

if (!assets.size) {
  console.error('Startsidan saknar en byggd JavaScript-fil att kontrollera')
  process.exitCode = 1
}
for (const path of [...assets].slice(0, 2)) {
  for (const method of ['GET', 'HEAD']) {
    try {
      const response = await fetch(new URL(path, origin), { method, redirect: 'manual', signal: AbortSignal.timeout(15000) })
      if (response.status !== 200 || !/javascript/.test(response.headers.get('content-type') || '')) throw new Error(`HTTP ${response.status}, fel filtyp`)
      console.log(`${method} ${path} → 200 JavaScript`)
    } catch (error) {
      process.exitCode = 1
      console.error(`${method} ${path} → ${error.message}`)
    }
  }
}
