import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import AgencyCityCategoryPage from '@/pages/seo/AgencyCityCategoryPage'
import { localAgencies, type PublicProfile } from './localAgencies'
import { shouldIndexCityService } from './seoCityIndexing'
import { getAllStaticSeoRoutes, generateSitemapXml, renderStaticHtml } from './seoStatic'
import { getNearbyCities } from './seoCities'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/hooks/useAgencyDirectory', () => ({ useAgencyDirectory: () => ({ agencies: [], loading: false, error: false }) }))
vi.stubGlobal('scrollTo', vi.fn())
afterEach(() => { cleanup(); vi.restoreAllMocks() })

const profile = (slug: string, name: string, city = 'Solna'): PublicProfile => ({
  slug, company_name: name, city, categories: ['Google Ads'], bio: 'Sökannonser och uppföljning.',
})
const routes = getAllStaticSeoRoutes()
const template = '<html><head></head><body><div id="root"></div></body></html>'

describe('local directory in static HTML and the app', () => {
  it.each([
    ['vasteras/google-ads', 'Google Ads-byrå i Västerås'],
    ['goteborg/webbutveckling', 'Webbyrå i Göteborg'],
    ['orebro/digital-marknadsforing', 'SEM-byrå och digital marknadsföring i Örebro'],
    ['orebro/seo', 'SEO-byrå i Örebro'],
    ['malmo/webbutveckling', 'Webbyrå i Malmö'],
    ['uppsala/webbutveckling', 'Webbyrå i Uppsala'],
    ['linkoping/google-ads', 'Google Ads-byrå i Linköping'],
    ['stockholm/google-ads', 'Google Ads-byrå i Stockholm'],
    ['goteborg/ehandel', 'E-handelsbyrå i Göteborg'],
    ['stockholm/ehandel', 'E-handelsbyrå i Stockholm'],
    ['norrkoping/seo', 'SEO-byrå i Norrköping'],
  ])('keeps the directory, price table, metadata and four questions on %s', (key, h1) => {
    const path = '/byraer/' + key
    const route = routes.find(item => item.path === path)!
    const doc = new DOMParser().parseFromString(renderStaticHtml(template, route), 'text/html')
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
    expect(route.noindex).toBe(false)
    expect(route.title.length).toBeLessThanOrEqual(60)
    expect(route.description.length).toBeLessThanOrEqual(155)
    expect(doc.querySelector('h1')?.textContent).toBe(h1)
    expect(doc.querySelector('main table tbody tr')).toBeTruthy()
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://updro.se' + path)
    expect(graph.find((node: { '@type': string }) => node['@type'] === 'FAQPage').mainEntity).toHaveLength(4)
    render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/byraer/:stad/:kategori" element={<AgencyCityCategoryPage />} /></Routes></MemoryRouter>)
    expect(document.title).toBe(route.title)
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(h1)
    expect(screen.getAllByRole('table')[0]).toBeVisible()
    for (const entry of route.directory!.agencies) {
      expect([...doc.querySelectorAll('main a')].some(a => a.getAttribute('href') === entry.href)).toBe(true)
      expect(screen.getByRole('link', { name: entry.name + ', byråns webbplats' })).toHaveAttribute('href', entry.href)
    }
    const [city, service] = key.split('/')
    expect(route.nearbyLinks?.map(link => link.href)).toEqual(getNearbyCities(city!, 3).map(other => '/byraer/' + other.slug + '/' + service))
    expect(route.faq).toHaveLength(4)
    expect(document.querySelectorAll('summary')).toHaveLength(4)
    if (city === 'vasteras') expect(doc.querySelector('main')!.textContent!.split(/\s+/).length).toBeGreaterThan(600)
  })

  it('counts distinct businesses, includes real profiles and excludes thin pages from the sitemap', () => {
    const two = [profile('ett', 'Ett'), profile('tva', 'Två'), profile('tva-ab', 'Två AB'), profile('annan', 'Annan ort', 'Lund')]
    const sparse = [...two, profile('demo', 'Demo'), { ...profile('tom', 'Tom profil'), bio: null }]
    const three = [...sparse, profile('tre', 'Tre')]
    const path = '/byraer/solna/google-ads'
    expect(shouldIndexCityService('solna', 'google-ads', two)).toBe(false)
    expect(shouldIndexCityService('solna', 'google-ads', three)).toBe(true)
    for (const [profiles, index] of [[sparse, false], [three, true]] as const) {
      const inventory = getAllStaticSeoRoutes(profiles)
      expect(generateSitemapXml(inventory.filter(route => !route.noindex)).includes('<loc>https://updro.se' + path + '</loc>')).toBe(index)
      const route = inventory.find(item => item.path === path)!
      expect(route.noindex).toBe(!index)
      expect(renderStaticHtml(template, route)).toContain('href="/byra/ett"')
    }
    const duplicate = localAgencies('vasteras', 'google-ads', [profile('quicknet', 'QuickNet AB', ' Västerås ')])
    expect(duplicate).toHaveLength(3)
    expect(duplicate.filter(item => item.profile).map(item => item.href)).toEqual(['/byra/quicknet'])
  })

  it('keeps separately registered profiles with the same name while excluding only the confirmed QA profile', () => {
    const listings = localAgencies('solna', 'google-ads', [
      profile('nordic-ai-111', 'Nordic Ai Systems'),
      profile('nordic-ai-222', 'Nordic Ai Systems'),
      profile('testverkstaden', 'Testverkstaden AB'),
      profile('test-test-bd4758', 'test test'),
    ])
    expect(listings.map(agency => agency.href)).toEqual([
      '/byra/nordic-ai-111', '/byra/nordic-ai-222', '/byra/testverkstaden',
    ])
  })

  it('describes actual directory entries in static and rendered schema without claiming Updro supplies the service', () => {
    const path = '/byraer/vasteras/google-ads'
    const route = routes.find(item => item.path === path)!
    const doc = new DOMParser().parseFromString(renderStaticHtml(template, route), 'text/html')
    const graph = JSON.parse(doc.querySelector('script[type="application/ld+json"]')!.textContent!)['@graph']
    const staticDirectory = graph.find((node: { '@type': string }) => node['@type'] === 'CollectionPage')
    render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/byraer/:stad/:kategori" element={<AgencyCityCategoryPage />} /></Routes></MemoryRouter>)
    const renderedDirectory = JSON.parse(document.querySelector('#city-cat-directory-jsonld')!.textContent!)
    expect(renderedDirectory).toEqual(staticDirectory)
    expect(staticDirectory.publisher).toEqual({ '@id': 'https://updro.se/#organization' })
    expect(staticDirectory.mainEntity.numberOfItems).toBe(route.directory!.agencies.length)
    expect(staticDirectory.mainEntity.itemListElement).toEqual(route.directory!.agencies.map((agency, index) => ({
      '@type': 'ListItem', position: index + 1, name: agency.name, url: new URL(agency.href, 'https://updro.se').href,
    })))
    expect(staticDirectory).not.toHaveProperty('provider')
    expect(staticDirectory).not.toHaveProperty('offers')
    expect(document.getElementById('city-cat-service-jsonld')).toBeNull()
    expect(screen.getByRole('link', { name: 'Jämför offerter gratis' })).toHaveAttribute('href', '/publicera?kategori=Google+Ads&beskrivning=' + new URLSearchParams({ x: 'Vi söker en byrå i Västerås.' }).toString().slice(2))
  })
})
