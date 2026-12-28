import { describe, expect, it } from 'vitest'
import { DIGITAL_AGENCY_FINDER, WEB_AGENCY_FINDER, agencyFinderStaticContent } from './agencyFinder'
import { PRICE_MATRIX, findPriceGuide } from './priceGuideData'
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

  it('hjälper köparen att välja webbyrå utan att lova tre svar', () => {
    const page = WEB_AGENCY_FINDER
    const content = agencyFinderStaticContent(page)
    expect(content.intro).toBe(page.intro)
    // /publicera answers searches for quotes; this page answers how to choose.
    expect(page.h1).toMatch(/bra webbyrå/i)
    expect(page.title + page.h1).not.toMatch(/offert/i)
    expect(page.intro).toMatch(/gratis.*börja utan konto/i)
    expect(page.intro).toMatch(/granskar.*högst tre byråer kan lämna offert.*väljer själv/i)
    // Search engines and AI answers quote the first sentence.
    expect(page.intro).toMatch(/^På Updro kan du jämföra offerter från webbyråer gratis\./)
    const enquiry = new URL(content.cta.href, page.canonical)
    expect(enquiry.searchParams.get('kategori')).toBe('Webbutveckling')
    expect(enquiry.searchParams.get('beskrivning')).toBe(page.wizardDescription)
  })

  it('svarar på småföretagets prisfråga med samma belopp som pristabellen', () => {
    const answer = findPriceGuide('hemsida')!.quickAnswer
    for (const level of ['enkel', 'standard'] as const) {
      expect(answer).toContain(PRICE_MATRIX['hemsida']![level].range.replace(' – ', '–'))
    }
    expect(answer).toMatch(/litet företag.*riktvärden/i)
  })

  it('räknar med tolv månaders drift och lägger bara till textkostnaden där den saknas', () => {
    const { priceText } = WEB_AGENCY_FINDER
    expect(priceText).toMatch(/fiktiva exemplet.*exklusive moms/i)
    expect(priceText).toContain('inklusive texter')
    const amounts = [...priceText.matchAll(/(\d[\d\s]*) kr\b/g)].map(match => Number(match[1]!.replace(/\s/g, '')))
    const [siteA, copyA, siteWithCopyB, monthly, totalA, totalB, ownCopyA] = amounts as [number, number, number, number, number, number, number]
    expect(totalA).toBe(siteA + copyA + 12 * monthly)
    expect(totalB).toBe(siteWithCopyB + 12 * monthly)
    expect(ownCopyA).toBe(siteA + 12 * monthly)
    expect(totalB).toBeLessThan(totalA)
    expect(ownCopyA).toBeLessThan(totalB)
  })

  it('visar jämförelsegrund och villkor när kunden begär Google Ads-offerter', () => {
    const guide = findPriceGuide('google-ads')
    expect(DIGITAL_AGENCY_FINDER.relatedLinks?.some(link => link.href === `/priser/${guide?.slug}`)).toBe(true)
    const answers = guide?.faq.map(item => item.a)
    expect(answers).toContainEqual(expect.stringMatching(/samma annonsbudget.*minimiarvode/))
    expect(answers).toContainEqual(expect.stringMatching(/gratis.*högst tre byråer.*väljer själv/))
  })
})
