import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchPublishedArticles, fetchPublicProfiles } from '../../build/publicContent'
import { generateSitemapXml, getAllStaticSeoRoutes, renderStaticHtml } from './seoStatic'
import { shouldIndexPublicAgency } from './seoAgencyProfile'
import { UPDRO_OPERATOR_DISCLOSURE } from './agencyPublicTrust'

afterEach(() => vi.unstubAllGlobals())
beforeEach(() => vi.stubGlobal('AbortSignal', { timeout: () => new AbortController().signal }))
const row = (index: number) => ({
  slug: `guide-${index}`, h1: `Guide ${index}`, meta_title: `Guide ${index} | Updro`, meta_desc: 'Publicerad beskrivning.',
  published_date: '2026-03-10', updated_date: '2026-11-11', sections: [], faq: [], related_links: [],
})

describe('published content build', () => {
  it('keeps legitimate account slugs with Swedish letters or truncation hyphens in both build data and sitemap', async () => {
    const slugs = ['söder-byrå-123abc', `${'a'.repeat(71)}--123abc`]
    const profiles = slugs.map(slug => ({ slug, company_name: 'Söder Byrå', city: 'Stockholm', categories: ['Webbutveckling'], bio: 'Vi bygger webbplatser för föreningar.' }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(profiles))))
    const exported = await fetchPublicProfiles('https://public.example', 'anonymous-key')
    expect(exported.map(profile => profile.slug)).toEqual(slugs)
    const routes = getAllStaticSeoRoutes(exported)
    const sitemap = generateSitemapXml(routes.filter(route => !route.noindex))
    for (const slug of slugs) {
      expect(routes.some(route => route.path === `/byra/${slug}`)).toBe(true)
      expect(sitemap).toContain(`/byra/${slug}</loc>`)
    }
  })

  it('excludes confirmed QA data from the public build, routes and schema without matching ordinary business names', async () => {
    const profiles = [
      { company_name: 'test test', slug: 'test-test-bd4758', city: 'Linköping', categories: ['Webbutveckling'], bio: 'TEST Hark. Inget riktigt arbete.' },
      { company_name: 'Testverkstaden AB', slug: 'testverkstaden', city: 'Linköping', categories: ['Webbutveckling'], bio: 'Vi hjälper företag med testning.' },
      { company_name: 'Aurora Media AB', slug: 'aurora-media-ab', city: 'Linköping', categories: ['Webbutveckling'], bio: 'Vi bygger webbplatser.' },
    ]
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(profiles))))
    expect((await fetchPublicProfiles('https://public.example', 'anonymous-key')).map(profile => profile.slug))
      .toEqual(['testverkstaden', 'aurora-media-ab'])
    // The static-route consumer must also be safe when supplied stale build data.
    const routes = getAllStaticSeoRoutes(profiles)
    expect(routes.some(route => route.path === '/byra/test-test-bd4758')).toBe(false)
    expect(JSON.stringify(routes)).not.toContain('test-test-bd4758')
    const sitemap = generateSitemapXml(routes.filter(route => !route.noindex))
    expect(sitemap).toContain('/byra/testverkstaden</loc>')
    expect(sitemap).not.toContain('test-test-bd4758')
    const template = '<html><head></head><body><div id="root"></div></body></html>'
    for (const path of ['/byraer/linkoping', '/byra/aurora-media-ab']) {
      const html = renderStaticHtml(template, routes.find(route => route.path === path)!)
      expect(html).toContain(UPDRO_OPERATOR_DISCLOSURE)
      expect(html).not.toContain('TEST Hark')
      expect(html).not.toContain('test-test-bd4758')
    }
  })

  it('paginates all published articles in stable order without selecting private CMS fields', async () => {
    const requests: URL[] = []
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      requests.push(new URL(String(input)))
      return new Response(JSON.stringify(requests.length === 1 ? Array.from({ length: 100 }, (_, index) => row(index)) : [row(100)]))
    })
    vi.stubGlobal('fetch', fetchMock)
    const articles = await fetchPublishedArticles('https://public.example', 'anonymous-key')
    expect(articles).toHaveLength(101)
    expect(articles.at(-1)?.slug).toBe('guide-100')
    for (const [index, url] of requests.entries()) {
      expect(url.pathname).toBe('/rest/v1/articles')
      expect(url.searchParams.get('status')).toBe('eq.published')
      expect(url.searchParams.get('order')).toBe('slug.asc')
      expect(url.searchParams.get('offset')).toBe(String(index * 100))
      expect(url.searchParams.has('slug')).toBe(false)
      expect(url.searchParams.get('select')).not.toMatch(/author_id|created_by|internal|\*/)
    }
    const routes = getAllStaticSeoRoutes([], articles)
    const html = renderStaticHtml('<html><head></head><body><div id="root"></div></body></html>', routes.find(route => route.path === '/artiklar/guide-100')!)
    expect(html).toContain('<title>Guide 100 | Updro</title>')
    expect(html).toContain('"dateModified":"2026-11-11"')
    expect(generateSitemapXml(routes.filter(route => !route.noindex))).toContain('/artiklar/guide-100</loc>')
  })

  it('builds actual profiles outside the city catalogue, but excludes empty registrations from the sitemap', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify([
      { company_name: 'Offentlig Byrå', slug: 'offentlig-byra', city: 'Enköping', categories: ['Webbutveckling'], bio: 'Vi bygger webbplatser för föreningar.', private_email: 'private@example.se' },
      { company_name: 'Tom profil', slug: 'tom-profil', city: '', categories: [], bio: null },
      { company_name: 'test test', slug: 'test-test', city: 'Stockholm', categories: ['Webbutveckling'], bio: 'TEST Hark - testbyrå för QA. Inget rikt arbete.' },
    ])))
    vi.stubGlobal('fetch', fetchMock)
    const profiles = await fetchPublicProfiles('https://public.example', 'anonymous-key')
    expect(profiles).toHaveLength(3)
    expect(profiles[0]).not.toHaveProperty('private_email')
    const routes = getAllStaticSeoRoutes(profiles)
    const profile = routes.find(route => route.path === '/byra/offentlig-byra')!
    const empty = routes.find(route => route.path === '/byra/tom-profil')!
    expect(shouldIndexPublicAgency(profiles[0]!)).toBe(true)
    expect(profile.noindex).toBe(false)
    expect(empty.noindex).toBe(true)
    const html = renderStaticHtml('<html><head></head><body><div id="root"></div></body></html>', profile)
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.querySelector('h1')?.textContent).toBe('Offentlig Byrå')
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://updro.se/byra/offentlig-byra')
    expect(html).toContain('Vi bygger webbplatser för föreningar.')
    expect(html).toContain('"@type":"ProfessionalService"')
    const sitemap = generateSitemapXml(routes.filter(route => !route.noindex))
    expect(sitemap).toContain('/byra/offentlig-byra</loc>')
    expect(sitemap).not.toContain('/byra/tom-profil')
    expect(sitemap).not.toContain('/byra/test-test')
    expect(shouldIndexPublicAgency(profiles[2]!)).toBe(false)
    expect(routes.find(route => route.path === '/byraer')?.links).toContainEqual({ label: 'Offentlig Byrå', href: '/byra/offentlig-byra' })
  })
})
