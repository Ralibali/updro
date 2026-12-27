import { describe, expect, it } from 'vitest'
import {
  SITE_URL,
  getAllStaticSeoRoutes,
  getBreadcrumbs,
  getIndexableSeoRoutes,
  getNoindexSeoRoutes,
  renderStaticHtml,
  generateSitemapXml,
  type StaticSeoRoute,
} from './seoStatic'
import { FOOTER_CITY_LINKS, FOOTER_COLUMNS, FOOTER_LEGAL_LINKS } from './footerLinks'
import { STRIPE_PRODUCTS, TRIAL_LEADS } from './constants'
import { HOME_H1, HOME_TITLE } from './homeSeo'

const TEMPLATE = `<!doctype html>
<html lang="sv">
  <head>
    <title>Malltitel</title>
    <meta name="description" content="mallbeskrivning" />
    <meta name="robots" content="index, follow" />
    <link rel="canonical" href="/" />
    <meta property="og:title" content="mall" />
    <meta name="twitter:card" content="summary" />
    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[]}</script>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`

const routes = getAllStaticSeoRoutes()
const route = (path: string) => {
  const found = routes.find(candidate => candidate.path === path)
  if (!found) throw new Error(`Saknar route ${path}`)
  return found
}
const countMatches = (html: string, regex: RegExp) => (html.match(regex) || []).length
const internalLinks = (html: string) => countMatches(html, /<a\s[^>]*href="\/(?!\/)/gi)
const render = (path: string) => renderStaticHtml(TEMPLATE, route(path))

describe('substantive crawlable content', () => {
  it('links to the offer comparison and renders its worked example in the first response', () => {
    const path = '/verktyg/jamfor-byraofferter'
    expect(render('/verktyg')).toContain(`href="${path}"`)
    expect(generateSitemapXml()).toContain(`<loc>${SITE_URL}${path}</loc>`)
    const page = render(path)
    expect(page).toContain('Räkneexempel med två fiktiva webbyråer')
    expect(page).toContain('<td>66 600 kr</td>')
    expect(page).toContain('<td>63 400 kr</td>')
    expect(page).toContain('3 200 kr billigare')
    expect(page).toContain('Vilken bindnings- och uppsägningstid gäller?')
  })
  it('renders the agency prices, trial and break-even point in the public price page', () => {
    const html = render('/priser').replace(/\u00a0/g, ' ')
    const { lead, monthly, yearly } = STRIPE_PRODUCTS
    expect(html).toContain(`${lead.price} kr per uppdrag`)
    expect(html).toContain(`${monthly.price.toLocaleString('sv-SE').replace(/\u00a0/g, ' ')} kr i månaden`)
    expect(html).toContain(`${yearly.price.toLocaleString('sv-SE').replace(/\u00a0/g, ' ')} kr per år exkl. moms`)
    expect(html).toContain(`${TRIAL_LEADS} lead-krediter`)
    expect(html).toContain(`${Math.floor(monthly.price / lead.price) + 1} betalda upplåsningar`)
    expect(html).toContain('Byråpriserna är exklusive moms')
    expect(html).toContain('href="/registrera/byra"')
  })

  it('renders the reviewed SEO buying guide and source before JavaScript runs', () => {
    const html = render('/basta-seo-byran')
    expect(html).toContain('Sex frågor som gör offerterna jämförbara')
    expect(html).toContain('<table>')
    expect(html).toContain('https://developers.google.com/search/docs/fundamentals/do-i-need-seo')
    expect(html).not.toContain('Topp 10')
    expect(html).toContain('/publicera?kategori=SEO')
    expect(html).toContain('15 000 – 30 000 kr')
    expect(render('/priser')).toContain('href="/digital-marknadsforing/pris"')
  })
  it('includes actual service and local guide sections', () => {
    for (const path of ['/digital-marknadsforing', '/byraer/stockholm/ehandel']) {
      const page = route(path)
      expect(page.sections?.length).toBeGreaterThan(0)
      expect(render(path)).toContain(page.sections![0]!.heading)
    }
  })
  it('escapes HTML in body content and only assigns known modification dates', () => {
    const html = renderStaticHtml(TEMPLATE, { ...route('/'), sections: [{ heading: 'A <script>', content: '<img src=x onerror=alert(1)>' }] })
    expect(html).toContain('&lt;img')
    expect(html).not.toContain('<img src=x')
    const sitemap = generateSitemapXml()
    const homeEntry = sitemap.split('<url><loc>https://updro.se/</loc>')[1]!.split('</url>')[0]
    expect(homeEntry).not.toContain('<lastmod>')
    expect(sitemap).toContain('<lastmod>2026-12-28</lastmod>')
  })
})

describe('seoStatic routes', () => {
  it('har unika paths', () => {
    const paths = routes.map(candidate => candidate.path)
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths.length).toBeGreaterThan(50)
  })

  it('alltid har title, description och h1', () => {
    for (const candidate of routes) {
      expect(candidate.title.trim().length, candidate.path).toBeGreaterThan(0)
      expect(candidate.description.trim().length, candidate.path).toBeGreaterThan(0)
      expect(candidate.h1.trim().length, candidate.path).toBeGreaterThan(0)
    }
  })
})

describe('renderStaticHtml head-metadata', () => {
  it('preloads the responsive home hero before JavaScript, only on the homepage', () => {
    const doc = new DOMParser().parseFromString(render('/'), 'text/html')
    const preload = doc.head.querySelector('link[rel=preload][as=image]')!
    expect(preload.getAttribute('href')).toBe('/images/home/studio-hero.webp')
    expect(preload.getAttribute('imagesrcset')).toContain('studio-hero-small.webp 720w')
    expect(preload.getAttribute('imagesizes')).toContain('calc(100vw - 32px)')
    for (const path of ['/byraer', '/seo/pris']) {
      expect(render(path)).not.toContain('studio-hero')
    }
  })
  it('ger exakt en title, description, canonical, robots, H1 och JSON-LD', () => {
    for (const path of ['/', '/seo', '/byraer', '/priser/google-ads', '/byraer/stockholm/webbutveckling']) {
      const html = render(path)
      expect(countMatches(html, /<title>/gi), path).toBe(1)
      expect(countMatches(html, /<meta\s+name="description"/gi), path).toBe(1)
      expect(countMatches(html, /<link\s+rel="canonical"/gi), path).toBe(1)
      expect(countMatches(html, /<meta\s+name="robots"/gi), path).toBe(1)
      expect(countMatches(html, /<h1[\s>]/gi), path).toBe(1)
      expect(countMatches(html, /<script type="application\/ld\+json"[^>]*>/gi), path).toBe(1)
    }
  })

  it('skriver absolut canonical', () => {
    expect(render('/')).toContain(`<link rel="canonical" href="${SITE_URL}/" />`)
    expect(render('/seo')).toContain(`<link rel="canonical" href="${SITE_URL}/seo" />`)
  })

  it('ger /publicera/webbutveckling unik prerender skild från hem och /publicera', () => {
    const path = '/publicera/webbutveckling'
    const html = render(path)
    const publicera = route('/publicera')
    const category = route(path)

    expect(category.title).not.toBe(HOME_TITLE)
    expect(category.title).not.toBe(publicera.title)
    expect(category.h1).not.toBe(HOME_H1)
    expect(category.h1).not.toBe(publicera.h1)
    expect(category.h1).not.toContain('Jämför rätt byrå')

    expect(html).toContain(`<link rel="canonical" href="${SITE_URL}${path}" />`)
    expect(html).toContain(`<meta property="og:url" content="${SITE_URL}${path}" />`)
    expect(html).toContain(`<title>${category.title}</title>`)
    expect(html).toContain(`<h1>${category.h1}</h1>`)
    expect(html).toContain(`data-static-route="${path}"`)
    expect(html).not.toContain(`data-static-route="/"`)
    expect(html).not.toContain(`<link rel="canonical" href="${SITE_URL}/" />`)
    expect(html).not.toContain(`<h1>${HOME_H1}</h1>`)
  })

  it('sätter noindex på noindex-routes och index på indexbara', () => {
    const noindexRoute = getNoindexSeoRoutes().find(route => route.path.startsWith('/byraer/'))!
    expect(noindexRoute).toBeDefined()
    expect(renderStaticHtml(TEMPLATE, noindexRoute)).toContain('<meta name="robots" content="noindex, follow" />')
    expect(render(getIndexableSeoRoutes()[0]!.path)).toContain('content="index, follow')
  })
})

describe('renderStaticHtml crawlbar body', () => {
  it('har exakt en header och en footer', () => {
    for (const path of ['/', '/seo', '/byraer/stockholm']) {
      const html = render(path)
      expect(countMatches(html, /<header[\s>]/gi), path).toBe(1)
      expect(countMatches(html, /<footer[\s>]/gi), path).toBe(1)
    }
  })

  it('header speglar Navbar med huvudlänkar, kategorier och CTA', () => {
    const html = render('/')
    expect(html).toContain('aria-label="Huvudnavigation"')
    expect(html).toContain('<a href="/byraer">Hitta byrå</a>')
    expect(html).toContain('<a href="/for-byraer">För byråer</a>')
    expect(html).toContain('<a href="/om-oss">Om Updro</a>')
    expect(html).toContain('<a href="/publicera">Beskriv ditt projekt</a>')
    expect(html).toContain('aria-label="Kategorier"')
    // Samtliga tjänstekategorier ska vara crawlbara från headern.
    expect(html).toContain('<a href="/webbutveckling">')
    expect(html).toContain('<a href="/seo">')
  })

  it('footer speglar Footer.tsx via delade FOOTER_-data', () => {
    const html = render('/')
    for (const column of FOOTER_COLUMNS) {
      expect(html).toContain(`<h2>${column.title.replace('&', '&amp;')}</h2>`)
      for (const link of column.links) expect(html).toContain(`href="${link.href}"`)
    }
    for (const city of FOOTER_CITY_LINKS) expect(html).toContain(`href="${city.href}"`)
    for (const legal of FOOTER_LEGAL_LINKS) expect(html).toContain(`href="${legal.href}"`)
    expect(html).toContain('Aurora Media AB')
  })

  it('har minst 10 interna länkar per sida', () => {
    for (const candidate of ['/', '/seo', '/byraer', '/artiklar', '/verktyg', '/byraer/stockholm/webbutveckling']) {
      expect(internalLinks(render(candidate)), candidate).toBeGreaterThanOrEqual(10)
    }
  })

  it('ger /webbutveckling hero-CTA till /publicera/webbutveckling i first-byte HTML', () => {
    const html = render('/webbutveckling')
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? ''
    expect(html).toContain('data-static-route="/webbutveckling"')
    expect(main).toContain('<h1>')
    expect(main).toContain('<a href="/publicera/webbutveckling">Jämför offerter gratis</a>')
    expect(html).toMatch(/<header[\s\S]*href="\/publicera">Beskriv ditt projekt<\/a>/)
  })
})

describe('brödsmulor och BreadcrumbList', () => {
  it('startsidan har varken brödsmulor eller BreadcrumbList', () => {
    const html = render('/')
    expect(html).not.toContain('aria-label="Brödsmulor"')
    expect(html).not.toContain('BreadcrumbList')
    expect(getBreadcrumbs(route('/'))).toEqual([])
  })

  it('undersidor får brödsmulor med Hem först och aktuell sida sist', () => {
    const crumbs = getBreadcrumbs(route('/byraer/stockholm'))
    expect(crumbs[0]).toEqual({ name: 'Hem', path: '/' })
    expect(crumbs[crumbs.length - 1]!.path).toBe('/byraer/stockholm')
    const html = render('/byraer/stockholm')
    expect(html).toContain('aria-label="Brödsmulor"')
    expect(html).toContain('aria-current="page"')
  })

  it('undersidor får BreadcrumbList i JSON-LD med korrekta positioner', () => {
    const html = render('/byraer/stockholm')
    const match = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)
    expect(match).toBeTruthy()
    const graph = JSON.parse(match![1]!)['@graph'] as { '@type': string; itemListElement?: { position: number; name: string; item: string }[] }[]
    const breadcrumbList = graph.find(node => node['@type'] === 'BreadcrumbList')
    expect(breadcrumbList).toBeDefined()
    expect(breadcrumbList!.itemListElement![0]).toEqual({ '@type': 'ListItem', position: 1, name: 'Hem', item: `${SITE_URL}/` })
    expect(breadcrumbList!.itemListElement!.at(-1)!.item).toBe(`${SITE_URL}/byraer/stockholm`)
    // Stadskatalogen är en CollectionPage; organisation och webbplats finns kvar.
    for (const type of ['Organization', 'WebSite', 'CollectionPage']) {
      expect(graph.some(node => node['@type'] === type), type).toBe(true)
    }
  })
})

describe('renderStaticHtml robusthet', () => {
  it('escapar HTML i title, H1, länkar och FAQ', () => {
    const nasty: StaticSeoRoute = {
      path: '/test-esc',
      title: 'A & B <script> "citat"',
      description: 'beskrivning & <tag>',
      h1: 'Rubrik & <b>',
      priority: 0.5,
      changefreq: 'monthly',
      links: [{ label: 'Länk & <em>', href: '/byraer' }],
      faq: [{ q: 'Fråga & <i>?', a: 'Svar & <u>' }],
      cta: { label: 'CTA & <em>', href: '/publicera/webbutveckling' },
    }
    const html = renderStaticHtml(TEMPLATE, nasty)
    expect(html).toContain('<title>A &amp; B &lt;script&gt; &quot;citat&quot;</title>')
    expect(html).toContain('<h1>Rubrik &amp; &lt;b&gt;</h1>')
    expect(html).toContain('Länk &amp; &lt;em&gt;')
    expect(html).toContain('<a href="/publicera/webbutveckling">CTA &amp; &lt;em&gt;</a>')
    expect(html).not.toContain('<b></h1>')
  })

  it('kastar fel om rot-elementet saknas i mallen', () => {
    const broken = TEMPLATE.replace('<div id="root"></div>', '<div id="app"></div>')
    expect(() => renderStaticHtml(broken, route('/'))).toThrow(/root/)
  })

  it('kastar fel om </head> saknas i mallen', () => {
    const broken = TEMPLATE.replace('</head>', '')
    expect(() => renderStaticHtml(broken, route('/'))).toThrow(/head/)
  })

  it('bevarar FAQPage-schema för routes med FAQ', () => {
    const withFaq = routes.find(candidate => candidate.faq?.length)
    expect(withFaq).toBeDefined()
    const html = renderStaticHtml(TEMPLATE, withFaq!)
    expect(html).toContain('FAQPage')
    expect(html).toContain('<h2>Vanliga frågor</h2>')
  })
})
