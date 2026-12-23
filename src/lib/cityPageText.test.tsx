import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import AgencyCityPage from '@/pages/seo/AgencyCityPage'
import { cityPageText } from './cityPageText'
import { agencyNames, namedDescription } from './localDirectoryText'
import { localAgencies, localListingsChecked, type LocalAgency } from './localAgencies'
import { CITIES } from './seoCities'
import { getAllStaticSeoRoutes } from './seoStatic'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/hooks/useAgencyDirectory', () => ({ useAgencyDirectory: () => ({ agencies: [], shown: [], loading: false, error: false }) }))
vi.stubGlobal('scrollTo', vi.fn())
afterEach(cleanup)

const routes = getAllStaticSeoRoutes([])
const local = routes.filter(route => /^\/byraer\/(?!kategori\/)[a-z]+(\/|$)/.test(route.path) && !route.noindex)
const agency = (name: string, profile = false): LocalAgency => ({ name, profile, href: 'https://' + name + '.se/', description: '' })

describe('local search text', () => {
  it('names agencies in plain Swedish and counts the rest', () => {
    const list = ['A', 'B', 'C', 'D'].map(name => agency(name))
    expect(agencyNames(list)).toBe('A, B, C och D')
    expect(agencyNames(list, 2)).toBe('A, B och 2 till')
    expect(agencyNames([agency('A')])).toBe('A')
    expect(namedDescription('x'.repeat(160), '', list)).toBeUndefined()
    expect(agencyNames([{ ...agency('Aurora Media AB', true), operatorOwned: true }, agency('B')])).toBe('Aurora Media AB (driver Updro) och B')
  })

  it('gives every indexable local page a unique title that fits a search result', () => {
    expect(local.length).toBeGreaterThan(60)
    for (const route of local) {
      expect(route.title.length, route.path).toBeLessThanOrEqual(60)
      expect(route.description.length, route.path).toBeLessThanOrEqual(155)
      expect(route.intro, route.path).toBeTruthy()
    }
    expect(new Set(local.map(route => route.title)).size).toBe(local.length)
    expect(new Set(local.map(route => route.description)).size).toBe(local.length)
  })

  it('never compares agencies in a city where the site lists fewer than two', () => {
    for (const city of CITIES) {
      const names = new Set(localAgencies(city.slug, undefined, []).map(item => item.name))
      expect(cityPageText(city, localAgencies(city.slug, undefined, []), []).title.includes('jämför'), city.name).toBe(names.size > 1)
    }
  })

  it.each(['malmo', 'orebro', 'jonkoping', 'gavle'])('sends the same title from the server and the page in %s', slug => {
    const route = routes.find(item => item.path === '/byraer/' + slug)!
    render(<MemoryRouter initialEntries={[route.path]}><Routes><Route path="/byraer/:stad" element={<AgencyCityPage />} /></Routes></MemoryRouter>)
    expect(document.title).toBe(route.title)
    expect(document.querySelector('meta[name=description]')?.getAttribute('content')).toBe(route.description)
    const city = CITIES.find(item => item.slug === slug)!
    expect(screen.getByText(cityPageText(city).summary)).toBeVisible()
  })

  it('dates a page by the latest day somebody read the agencies own websites', () => {
    expect(localListingsChecked('gavle')).toBeUndefined()
    for (const slug of ['malmo', 'orebro']) {
      const checked = localListingsChecked(slug)!
      expect(checked).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(routes.find(route => route.path === '/byraer/' + slug)!.lastmod).toBe(checked)
    }
  })
})
