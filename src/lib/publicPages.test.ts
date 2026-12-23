import { afterEach, describe, expect, it, vi } from 'vitest'
import { CATEGORY_PRICE_MAP } from './categoryPriceMap'
import { findPriceGuide } from './priceGuideData'
import { articleSummaries, readPublicAgency, readPublicArticle } from './publicPages.server'
import { isKnownLink, lookupSeoHead, withKnownLinks } from './seoCatalogue.server'
import { resolveLegacyRedirect } from './seoRedirects'

const answer = (rows: unknown, status = 200) => vi.fn(async () => new Response(JSON.stringify(rows), { status }))
const agency = { slug: 'exempel-ab', company_name: 'Exempel AB', city: 'Lund', categories: ['SEO'], services: [], bio: 'Vi arbetar med SEO.' }

afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

describe('public pages read on the server', () => {
  it('serves a known article without asking the database', async () => {
    const fetcher = answer([])
    vi.stubGlobal('fetch', fetcher)
    const result = await readPublicArticle('seo-guide-foretag')
    expect(result.kind).toBe('found')
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('tells a missing article apart from a database that does not answer', async () => {
    vi.stubGlobal('fetch', answer([]))
    expect(await readPublicArticle('finns-inte')).toEqual({ kind: 'missing' })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.stubGlobal('fetch', answer({ message: 'nere' }, 500))
    expect(await readPublicArticle('finns-inte')).toEqual({ kind: 'unavailable' })
    vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('network') }))
    expect(await readPublicArticle('finns-inte')).toEqual({ kind: 'unavailable' })
  })

  it('never shows one agency on the address of another', async () => {
    vi.stubGlobal('fetch', answer([agency]))
    const found = await readPublicAgency('exempel-ab')
    expect(found).toMatchObject({ kind: 'found', page: { company_name: 'Exempel AB', city: 'Lund' } })
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await readPublicAgency('annan-byra')).toEqual({ kind: 'unavailable' })
  })

  it('leaves merged articles out of the article list', () => {
    const slugs = articleSummaries().map(article => article.slug)
    expect(slugs.length).toBeGreaterThan(20)
    expect(slugs.filter(slug => resolveLegacyRedirect('/artiklar/' + slug))).toEqual([])
  })

  it('recognises pages that exist, also through an old address', () => {
    expect(isKnownLink('/priser/hemsida')).toBe(true)
    expect(isKnownLink('/webbutveckling/pris?kalla=artikel')).toBe(true)
    expect(isKnownLink('https://www.google.com/')).toBe(true)
    expect(isKnownLink('/artiklar/avtal-digital-byra')).toBe(false)
    expect(lookupSeoHead('/blogg/vad-kostar-en-hemsida')).toBeNull()
  })

  it('keeps the words but drops the link when an article points to a page that never existed', async () => {
    const result = await readPublicArticle('seo-guide-foretag')
    if (result.kind !== 'found') throw new Error('artikeln saknas')
    const article = withKnownLinks({
      ...result.page,
      sections: [{ heading: 'Pris', content: 'Läs [prisguiden](/priser/hemsida) och [avtalsguiden](/artiklar/avtal-digital-byra).' }],
      relatedLinks: [{ label: 'Pris', href: '/priser/hemsida' }, { label: 'Avtal', href: '/artiklar/avtal-digital-byra' }],
    })
    expect(article.sections[0]?.content).toBe('Läs [prisguiden](/priser/hemsida) och avtalsguiden.')
    expect(article.relatedLinks.map(link => link.label)).toEqual(['Pris'])
  })

  it('links every category to a price guide that exists', () => {
    for (const { guideSlug } of Object.values(CATEGORY_PRICE_MAP)) expect(findPriceGuide(guideSlug), guideSlug).toBeDefined()
  })
})
