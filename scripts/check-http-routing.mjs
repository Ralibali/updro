// Run against a deployed origin to verify the HTTP response before React starts.
import { randomUUID } from 'node:crypto'
import { JSDOM } from 'jsdom'

const origin = new URL(process.argv[2] || 'https://updro.se').origin
const missing = `sidan-saknas-${randomUUID()}`
const pages = [
  ['/', 200],
  ['/seo/pris', 200],
  ['/byraer/stockholm/seo', 200],
  ['/artiklar/vad-kostar-en-hemsida-2026', 200],
  ['/publicera', 200],
  ['/logga-in', 200],
  [`/${missing}`, 404],
  [`/seo/${missing}`, 404],
  [`/artiklar/${missing}`, 404],
  [`/byra/${missing}`, 404],
  [`/assets/${missing}.js`, 404],
]

for (const [path, expected] of pages) {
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
      if (method === 'GET' && !asset) {
        if (!response.headers.get('content-type')?.includes('text/html')) throw new Error('HTML saknas')
        const document = new JSDOM(body).window.document
        if (expected === 404 && !/404|sidan hittades inte/i.test(document.querySelector('h1')?.textContent || '')) {
          throw new Error('svensk felsida saknas i serverns HTML')
        }
        if (expected === 200) {
          const href = document.querySelector('link[rel="canonical"]')?.getAttribute('href')
          if (!href || new URL(href, origin).pathname !== path) throw new Error('sidans canonical pekar på fel adress')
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
