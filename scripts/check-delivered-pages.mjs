// Reads every page in the sitemap from the built server, without running JavaScript.
// That is what a search engine gets first. Run after `bun run build`.
import { JSDOM } from 'jsdom'

const origin = 'https://updro.se'
const worker = (await import(new URL('../.output/server/index.mjs', import.meta.url))).default
const context = { waitUntil() {}, passThroughOnException() {} }
const request = path => worker.fetch(new Request(origin + path, { headers: { Accept: 'text/html' }, redirect: 'manual' }), {}, context)
const read = async path => {
  const response = await request(path)
  return { status: response.status, location: response.headers.get('location'), body: await response.text() }
}
const locations = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname)

const problems = []
const unavailable = []
const linkedFrom = new Map()
const index = await read('/sitemap-index.xml')
const pages = new Set()
for (const sitemap of locations(index.body)) for (const path of locations((await read(sitemap)).body)) pages.add(path)
if (pages.size < 100) problems.push(`sitemap: bara ${pages.size} sidor`)

for (const path of pages) {
  const { status, body } = await read(path)
  // The server answers 503 when the database is silent. That says nothing about the page.
  if (status === 503) { unavailable.push(path); continue }
  if (status !== 200) { problems.push(`${path}: HTTP ${status}`); continue }
  const { document } = new JSDOM(body).window
  const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href')
  if (!canonical || new URL(canonical).pathname !== path) problems.push(`${path}: canonical är ${canonical}`)
  if (document.querySelector('meta[name="robots"]')?.getAttribute('content')?.includes('noindex')) problems.push(`${path}: noindex men ligger i sitemap`)
  if (document.querySelectorAll('h1').length !== 1) problems.push(`${path}: ${document.querySelectorAll('h1').length} h1`)
  for (const link of document.querySelectorAll('a[href^="/"]')) {
    const target = new URL(link.getAttribute('href'), origin).pathname
    if (target !== path) linkedFrom.set(target, (linkedFrom.get(target) ?? new Set()).add(path))
  }
  for (const node of document.querySelectorAll('script, style, noscript, header, footer, nav')) node.remove()
  const words = document.body.textContent.trim().split(/\s+/).length
  if (words < 60) problems.push(`${path}: bara ${words} ord utan JavaScript`)
}

if (!unavailable.length) for (const path of pages) if (path !== '/' && !linkedFrom.has(path)) problems.push(`${path}: ingen annan sida länkar hit`)
for (const [target, sources] of linkedFrom) {
  if (pages.has(target)) continue
  const { status, location } = await read(target)
  if (status >= 300) problems.push(`${target}: HTTP ${status}${location ? ' till ' + location : ''}, länkad från ${[...sources].slice(0, 3).join(', ')}`)
}
for (const path of ['/finns-inte', '/artiklar/finns-inte', '/byra/finns-inte', '/byraer/finns-inte', '/seo/finns-inte', '/analys-data/linkoping']) {
  const { status } = await read(path)
  if (status !== 404) problems.push(`${path}: HTTP ${status}, väntade 404`)
}
const legacy = await read('/seo/linkoping')
const robots = new JSDOM(legacy.body).window.document.querySelector('meta[name="robots"]')?.getAttribute('content')
if (legacy.status !== 200 || robots !== 'noindex, follow') {
  problems.push(`/seo/linkoping: HTTP ${legacy.status}, robots ${robots}, väntade 200 med noindex, follow`)
}

if (unavailable.length) console.warn(`Databasen svarade inte för ${unavailable.length} sidor: ${unavailable.slice(0, 5).join(', ')}`)
if (problems.length) {
  console.error(problems.join('\n'))
  console.error(`\n${problems.length} fel på ${pages.size} sidor.`)
  process.exit(1)
}
console.log(`${pages.size - unavailable.length} av ${pages.size} sidor svarar 200 med rubrik, text och rätt adress.`)
process.exit(0)
