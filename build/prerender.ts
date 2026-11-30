import { promises as fs } from 'node:fs'
import path from 'node:path'
import { renderStaticHtml, type StaticSeoRoute } from '../src/lib/seoStatic'
import { privateEntries } from '../src/lib/privateSeo'
import { LEGACY_REDIRECTS, renderLegacyRedirectHtml } from '../src/lib/seoRedirects'

export async function prerender(DIST: string, publicRoutes: StaticSeoRoute[]) {
  const template = await fs.readFile(path.join(DIST, 'index.html'), 'utf8')
  const routes = [...publicRoutes, ...privateEntries.map(page => ({ ...page, priority: 0.1, changefreq: 'yearly' as const, noindex: true }))]
  let written = 0
  const errors: string[] = []

  const count = (html: string, regex: RegExp) => (html.match(regex) || []).length
  const MIN_INTERNAL_LINKS = 10

  // Hårda kontroller per sida – exakt en av varje unik head-tagg/H1/header/footer
  // samt tillräckligt många interna länkar för en crawlbar site-struktur.
  const verifyPage = (routePath: string, html: string) => {
    const checks = {
      title: count(html, /<title>/gi),
      description: count(html, /<meta\s+name="description"/gi),
      canonical: count(html, /<link\s+rel="canonical"/gi),
      robots: count(html, /<meta\s+name="robots"/gi),
      h1: count(html, /<h1[\s>]/gi),
      header: count(html, /<header[\s>]/gi),
      footer: count(html, /<footer[\s>]/gi),
    }
    const bad = Object.entries(checks).filter(([, value]) => value !== 1)
    if (bad.length) {
      errors.push(`${routePath}: ${bad.map(([key, value]) => `${key}=${value}`).join(', ')}`)
      return false
    }
    const internalLinks = count(html, /<a\s[^>]*href="\/(?!\/)/gi)
    if (internalLinks < MIN_INTERNAL_LINKS) {
      errors.push(`${routePath}: endast ${internalLinks} interna länkar (minst ${MIN_INTERNAL_LINKS} krävs)`)
      return false
    }
    return true
  }

  for (const route of routes) {
    const rel = route.path === '/' ? '' : route.path.replace(/^\/+|\/+$/g, '')
    const outDir = rel ? path.join(DIST, rel) : DIST
    const outFile = path.join(outDir, 'index.html')

    const html = renderStaticHtml(template, route)
    if (!verifyPage(route.path, html)) continue

    await fs.mkdir(outDir, { recursive: true })
    await fs.writeFile(outFile, html, 'utf8')
    written++
  }

  // dist/404.html: noindex + svensk 404-text, samma nav/footer som övriga sidor.
  // Värdar som serverar 404.html för okända vägar får då korrekt innehåll.
  const notFoundRoute: StaticSeoRoute = {
    path: '/404',
    title: 'Sidan hittades inte (404) | Updro',
    description: 'Sidan du letar efter finns inte eller har flyttats. Hitta digitala byråer, guider och verktyg på Updro.',
    h1: 'Sidan hittades inte',
    priority: 0.1,
    changefreq: 'yearly',
    noindex: true,
    links: [
      { label: 'Till startsidan', href: '/' },
      { label: 'Hitta digitala byråer', href: '/byraer' },
      { label: 'Beskriv ditt projekt', href: '/publicera' },
      { label: 'Artiklar och guider', href: '/artiklar' },
      { label: 'Gratis verktyg', href: '/verktyg' },
      { label: 'Priser', href: '/priser' },
    ],
  }
  const notFoundHtml = renderStaticHtml(template, notFoundRoute)
  if (verifyPage('/404', notFoundHtml)) {
    if (!notFoundHtml.includes('noindex')) {
      errors.push('/404: saknar noindex')
    } else {
      await fs.writeFile(path.join(DIST, '404.html'), notFoundHtml, 'utf8')
      written++
    }
  }

  // Static fallback for hosts that do not execute public/_redirects.
  const routePaths = new Set(routes.map(route => route.path))
  let redirectStubs = 0
  for (const redirect of LEGACY_REDIRECTS) {
    if (routePaths.has(redirect.from) || !routePaths.has(redirect.to)) {
      errors.push(`${redirect.from}: legacy-redirect krockar med en sida eller saknar målsida`)
      continue
    }
    const outDir = path.join(DIST, redirect.from.replace(/^\/+/, ''))
    await fs.mkdir(outDir, { recursive: true })
    await fs.writeFile(path.join(outDir, 'index.html'), renderLegacyRedirectHtml(redirect.to), 'utf8')
    redirectStubs++
  }

  // Some static hosts fall through to the SPA unless the directory index is explicit.
  const redirectsFile = path.join(DIST, '_redirects')
  const redirects = await fs.readFile(redirectsFile, 'utf8')
  const rewrites = routes.filter(route => route.path !== '/').map(route => route.path + '  ' + route.path + '/index.html  200')
  await fs.writeFile(redirectsFile, redirects.replace('/*  /index.html  200', [...rewrites, '/*  /index.html  200'].join('\n')), 'utf8')

  if (errors.length) {
    console.error(`❌ prerender: ${errors.length} sidor med dubbletter/saknade taggar eller för få interna länkar:`)
    for (const error of errors) console.error(`   - ${error}`)
    throw new Error('Prerender validation failed')
  }

  console.log(`✅ prerender: wrote ${written} static HTML files to dist/ (${routes.length} routes + 404.html) and ${redirectStubs} legacy redirects`)
}
