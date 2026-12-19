import { describe, expect, it } from 'vitest'
import { localAgencies } from '../lib/localAgencies'
import { getCityDeep } from '../lib/seoCityContent'
import { getAllStaticSeoRoutes, renderStaticHtml } from '../lib/seoStatic'

describe('Jönköping agency directory', () => {
  it('distinguishes editorial sources from profiles, also when the same company joins', () => {
    const examples = localAgencies('jonkoping', undefined, [])
    expect(examples.map(a => a.name)).toEqual(expect.arrayContaining(['Affärsdesign', 'Kreofix', 'Toxic']))
    expect(examples.every(a => !a.profile && a.href.startsWith('https://'))).toBe(true)
    const listed = localAgencies('jonkoping', undefined, [
      { company_name: 'Kreofix AB', slug: 'kreofix', city: 'Jönköping', categories: [], bio: null },
    ]).filter(a => a.name.includes('Kreofix'))
    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({ profile: true, href: '/byra/kreofix' })
  })

  it('renders the same search copy, source disclosure, correct offer path and canonical without JS', () => {
    const page = getAllStaticSeoRoutes([]).find(r => r.path === '/byraer/jonkoping')!
    const copy = getCityDeep('jonkoping')!
    expect(page.title).toBe(copy.searchTitle)
    expect(page.description).toBe(copy.searchDescription)
    expect(page.lastmod).toBe(copy.reviewedAt)
    const html = renderStaticHtml('<html><head></head><body><div id="root"></div></body></html>', page)
    const doc = new DOMParser().parseFromString(html, 'text/html')
    expect(doc.title).toBe(copy.searchTitle)
    expect(doc.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe('https://updro.se/byraer/jonkoping')
    const body = doc.querySelector('main')!
    expect(body.textContent).toContain('Redaktionell listning')
    expect(body.textContent).not.toContain('ingen lokal byrå')
    expect(body.querySelector('a[href="/publicera"]')).toBeTruthy()
    for (const href of ['https://www.affarsdesign.se/', 'https://kreofix.se/om', 'https://www.toxic.se/']) {
      expect(body.querySelector('a[href="' + href + '"]')).toBeTruthy()
    }
  })
})
