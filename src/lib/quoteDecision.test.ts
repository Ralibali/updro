import { describe, expect, it } from 'vitest'
import { DIGITAL_AGENCY_FINDER, WEB_AGENCY_FINDER, agencyFinderStaticContent } from './agencyFinder'
import { findPriceGuide } from './priceGuideData'
import { findTool } from './seoTools'

describe('Jämförelse av byråofferter', () => {
  it('länkar till samma verktyg i byråguiderna och deras statiska innehåll', () => {
    const slug = 'jamfor-byraofferter'
    expect(findTool(slug)).toBeDefined()
    for (const page of [WEB_AGENCY_FINDER, DIGITAL_AGENCY_FINDER]) {
      const href = `/verktyg/${slug}`
      expect(page.relatedLinks?.filter(link => link.href === href)).toHaveLength(1)
      const content = agencyFinderStaticContent(page)
      expect(content.links.filter(link => link.href === href)).toHaveLength(1)
      expect(content.cta.href).toMatch(/^\/publicera\?kategori=/)
    }
  })

  it('visar jämförelsegrund och villkor när kunden begär Google Ads-offerter', () => {
    const guide = findPriceGuide('google-ads')
    expect(DIGITAL_AGENCY_FINDER.relatedLinks?.some(link => link.href === `/priser/${guide?.slug}`)).toBe(true)
    const answers = guide?.faq.map(item => item.a)
    expect(answers).toContainEqual(expect.stringMatching(/samma annonsbudget.*minimiarvode/))
    expect(answers).toContainEqual(expect.stringMatching(/gratis.*högst tre byråer.*väljer själv/))
  })
})
