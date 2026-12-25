import { describe, expect, it } from 'vitest'
import { CATEGORIES } from './constants'
import { SEO_AGENCY_CATEGORIES } from './seoAgencyData'
import { findComparisonPage } from './seoComparisons'
import { resolveWizardCategory } from './wizardPrefill'
import { seoLeadPath } from './seoLeadPath'

describe('SEO entry points', () => {
  it('preserves valid wizard categories for every agency service', () => {
    for (const service of SEO_AGENCY_CATEGORIES) {
      const url = new URL(seoLeadPath(service.slug), 'https://updro.se')
      expect(CATEGORIES, service.slug).toContain(url.searchParams.get('kategori'))
    }
  })
  it('maps service aliases and leaves unknown labels unselected', () => {
    expect(seoLeadPath('Google Ads')).toBe('/publicera?kategori=Google%20Ads')
    expect(seoLeadPath('Apputveckling')).toBe('/publicera?kategori=App-utveckling')
    expect(seoLeadPath('seo')).toBe('/publicera?kategori=SEO')
    expect(seoLeadPath('digitala tjänster i Uppsala')).toBe('/publicera')
  })
  it('tells the agency which city the buyer looked at', () => {
    const local = new URL(seoLeadPath('google-ads', 'Linköping'), 'https://updro.se')
    expect(local.pathname).toBe('/publicera')
    expect(local.searchParams.get('kategori')).toBe('Google Ads')
    expect(local.searchParams.get('beskrivning')).toBe('Vi söker en byrå i Linköping.')
    expect(new URL(seoLeadPath(undefined, 'Malmö'), 'https://updro.se').searchParams.get('beskrivning')).toBe('Vi söker en byrå i Malmö.')
  })
})

describe('Tjänsteval från jämförelser', () => {
  it.each([
    ['basta-webbyran', 'Webbutveckling'],
    ['basta-ehandel-byran', 'E-handel'],
    ['basta-apputvecklare', 'App-utveckling'],
    ['basta-marknadsforingsbyra', 'Digital marknadsföring'],
    ['basta-designbyran', 'Grafisk design/UX'],
    ['basta-it-konsulten', 'IT-konsult'],
    ['basta-sociala-medier-byran', 'Sociala medier'],
    ['basta-ai-byran', 'AI-utveckling'],
    ['basta-google-ads-byran', 'Google Ads'],
    ['basta-ux-byran', 'Grafisk design/UX'],
    ['basta-seo-byran', 'SEO'],
  ])('öppnar offertformuläret med rätt val för %s', (slug, expected) => {
    const page = findComparisonPage(slug)
    const url = new URL(seoLeadPath(page?.category), 'https://updro.se')
    expect(url.pathname).toBe('/publicera')
    expect(resolveWizardCategory(null, url.searchParams.get('kategori'))).toBe(expected)
  })

  it.each(['updro-vs-offerta', 'updro-vs-hittabyra'])('lämnar allmänna jämförelser öppna för eget val på %s', slug => {
    const page = findComparisonPage(slug)
    expect(page).toBeDefined()
    expect(seoLeadPath(page?.category)).toBe('/publicera')
  })
})
