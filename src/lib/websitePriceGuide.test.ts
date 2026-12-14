import { describe, expect, it } from 'vitest'
import { publicArticle } from './seoArticleContent'
import { generateSitemapXml, getAllStaticSeoRoutes, renderStaticHtml } from './seoStatic'

const path = '/artiklar/vad-kostar-en-hemsida-2026'
const template = '<html><head></head><body><div id="root"></div></body></html>'

describe('website price guide publication', () => {
  it('renders the revised fallback and its sources without reattaching stale price enrichment', () => {
    const routes = getAllStaticSeoRoutes()
    const route = routes.find(page => page.path === path)!
    const html = renderStaticHtml(template, route)
    const doc = new DOMParser().parseFromString(html, 'text/html')

    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelector('h1')?.textContent).toBe('Vad kostar en hemsida 2026? Räkna på din budget')
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://updro.se' + path)
    expect(doc.body.textContent).toContain('Illustrativa budgetexempel, inte marknadspriser.')
    expect(doc.body.textContent).toContain('56 000 kr')
    expect(doc.body.textContent).toContain('62 000 kr')
    expect(doc.querySelector('a[href="https://developers.google.com/search/docs/fundamentals/seo-starter-guide"]')).not.toBeNull()
    expect(doc.querySelector('a[href="https://www.w3.org/WAI/planning/"]')).not.toBeNull()
    expect(doc.querySelector('a[href="https://wordpress.org/about/requirements/"]')).not.toBeNull()
    expect(doc.body.textContent).not.toMatch(/spara 50%|betalar sig ofta inom månader|baserad på oberoende marknadsdata|25 000 till 80 000|100 000 till 300 000|30% vid projektstart/)
    expect(html).toContain('"datePublished":"2026-01-15"')
    expect(html).toContain('"dateModified":"2026-12-14"')
    expect(generateSitemapXml(routes)).toContain(`<loc>https://updro.se${path}</loc><lastmod>2026-12-14</lastmod>`)
  })

  it('allows a future CMS revision to replace the fallback without importing the removed enrichment', () => {
    const cms = publicArticle({
      slug: 'vad-kostar-en-hemsida-2026', h1: 'Redaktörens nya prisguide', published_date: '2026-01-15',
      updated_date: '2027-01-04', intro: 'En senare självständig revision.',
      sections: [{ heading: 'Nytt verifierat underlag', content: 'Detta är redaktörens nya innehåll.' }],
      faq: [], related_links: [],
    })!
    const route = getAllStaticSeoRoutes([], [cms]).find(page => page.path === path)!
    const html = renderStaticHtml(template, route)

    expect(route.h1).toBe('Redaktörens nya prisguide')
    expect(route.sections).toEqual(cms.sections)
    expect(route.faq).toEqual([])
    expect(route.lastmod).toBe('2027-01-04')
    expect(html).toContain('Detta är redaktörens nya innehåll.')
    expect(html).not.toContain('Illustrativa budgetexempel, inte marknadspriser.')
    expect(html).not.toContain('Teknisk arkitektur och hur val av plattform påverkar budgeten')
  })
})
