import { categoryAdvice } from './agencyCategoryCopy'
import { getCityCategoryDeep } from './seoCityCategoryContent'
import { getNearbyCities, PRICE_RANGES } from './seoCities'
import { findPriceGuide, guidePriceTable, PRICE_MATRIX, priceGuideHref } from './priceGuideData'
import { localListingsChecked, type LocalAgency } from './localAgencies'
import { namedDescription, serviceField, serviceSummary } from './localDirectoryText'

const guideSlugs: Record<string, string> = {
  webbutveckling: 'hemsida', ehandel: 'e-handel', seo: 'seo', 'google-ads': 'google-ads',
  apputveckling: 'apputveckling', 'grafisk-design': 'design', 'ux-ui-design': 'ux-webbdesign',
}
const agencyTerms: Record<string, string> = {
  webbutveckling: 'Webbyrå', ehandel: 'E-handelsbyrå', seo: 'SEO-byrå', 'google-ads': 'Google Ads-byrå',
  'digital-marknadsforing': 'Digital marknadsföringsbyrå', apputveckling: 'Appbyrå', 'grafisk-design': 'Designbyrå',
  'e-postmarknadsforing': 'Byrå för e-postmarknadsföring', 'analys-data': 'Analysbyrå', 'ux-ui-design': 'UX- och UI-byrå',
}
const topics: Record<string, string> = { webbutveckling: 'en webbplats', ehandel: 'en e-handel', seo: 'SEO', 'google-ads': 'Google Ads', 'digital-marknadsforing': 'digital marknadsföring' }

/** What people call the agency when they search: "Webbyrå", "SEO-byrå". */
export const agencyTerm = (service: { slug: string; name: string }) => agencyTerms[service.slug] || 'Byrå för ' + service.name.toLowerCase()

const TITLE_MAX = 60
const localTitle = (h1: string) => [' – jämför byråer och priser', ' – jämför byråer', ' | Updro'].map(end => h1 + end).find(title => title.length <= TITLE_MAX) ?? h1

export function cityServiceGuide(city: { slug: string; name: string }, service: { slug: string; name: string }, agencies: LocalAgency[]) {
  const deep = getCityCategoryDeep(city.slug, service.slug)
  const term = agencyTerm(service)
  const field = serviceField(service.slug, service.name)
  const inSentence = /^(SEO|Google|UX)/.test(term) ? term : term.charAt(0).toLowerCase() + term.slice(1)
  const h1 = deep?.h1 || term + ' i ' + city.name
  const topic = topics[service.slug] || service.name.toLocaleLowerCase('sv')
  const guideSlug = guideSlugs[service.slug]
  const guide = guideSlug !== undefined ? findPriceGuide(guideSlug) : undefined
  const budget = PRICE_RANGES[service.slug]
  const standard = guide && PRICE_MATRIX[guide.matrixKey]!.standard.range
  const range = standard ? standard + (standard.includes('/') ? '' : ' per projekt') :
    budget && budget.min.toLocaleString('sv') + '–' + budget.max.toLocaleString('sv') + ' kr per ' + budget.unit
  const priceIntro = range ? 'Updros budgetexempel för ' + (guide ? 'ett standarduppdrag' : topic) + ' är ' + range + (service.slug === 'google-ads' ? ' i arvode, utöver annonsbudgeten.' : '.') : 'Be om en specificerad offert för uppdraget.'
  const intro = serviceSummary(city.name, field, agencies) + ' ' + priceIntro
  const priceHeading = 'Vad kostar ' + topic + ' i ' + city.name + '?'
  let pricing = guide ? guidePriceTable(guide) + '\n\nRiktvärden för svenska uppdrag från [Updros prisguide](' + priceGuideHref(guide.slug) + ').'
    : '| Del av offerten | Budgetunderlag |\n|---|---|\n| Genomförande | ' + (range || 'Pris enligt offert') + ' |\n| Start och uppföljning | Be om separat pris och omfattning |'
  if (city.slug === 'vasteras' && service.slug === 'google-ads') {
    pricing += ' Som jämförelse anger Rocket Digital 4 995 kr för sitt instegspaket och 9 995 kr för helhetspaketet på sin Västeråssida. Annonsbudgeten tillkommer. [Se leverantörens prisexempel](https://www.rocketdigital.se/google-ads-byra-vasteras/).'
  }
  const criteria = [
    categoryAdvice(service.slug),
    'Be om ett kundexempel som liknar ert uppdrag och fråga vad byrån själv levererade.',
    'Jämför vad som ingår i startpriset, vad som faktureras löpande och vad tilläggsarbete kostar.',
    'Skriv ned vem som äger konton och material och hur en annan leverantör kan ta över.',
  ]
  const sections = [
    { heading: priceHeading, content: pricing },
    { heading: 'Så väljer du ' + inSentence + ' i ' + city.name, content: criteria.map(item => '- ' + item).join('\n') },
    ...(deep?.sections || []).map((section, i) => ({ heading: section.heading, content: (i === 0 ? [deep!.intro, ...section.paragraphs] : section.paragraphs).join('\n\n') })),
  ]
  if (service.slug === 'webbutveckling' && ['kalmar', 'stockholm'].includes(city.slug)) {
    sections.push({
      heading: 'Vilka webbyråer arbetar i både Stockholm och Kalmar?',
      content: 'Wilson Creative har kontor i båda städerna och arbetar med webbutveckling, UX och e-handel. Be att få prata med teamet som ska bygga och förvalta webbplatsen. [Se byråns verksamhet](https://www.wilsoncreative.se/webbyra/).',
    })
  }
  if (city.slug === 'lund' && service.slug === 'digital-marknadsforing') {
    sections.push({
      heading: 'Vilka digitalbyråer i Lund arbetar med tech- och SaaS-företag?',
      content: 'Hildegun beskriver ett uppdrag för Ascend it. Bergholm Marketing och Kanban Marketing arbetar med B2B. För en abonnemangstjänst kan ni be om ett referensprojekt där byrån har följt en provkund hela vägen till betalande användare. [Läs Hildeguns kundcase](https://hildegun.se/case/ascend-it).',
    })
  }
  const faq = deep?.faq.slice(0, 4) || [
    { q: priceHeading, a: priceIntro + ' Be om en offert där leveranser och löpande kostnader står var för sig.' },
    { q: 'Hur jämför jag offerterna?', a: categoryAdvice(service.slug) },
    { q: 'Kan vi samarbeta på distans?', a: 'Ja. Ange om ni behöver fysiska möten i ' + city.name + ', vem som ska delta och hur ni vill följa upp arbetet mellan mötena.' },
    { q: 'Hur kontaktar jag en byrå?', a: 'Följ länken till byråns profil eller webbplats. Vill du jämföra offerter via Updro kan du beskriva ditt uppdrag gratis.' },
  ]
  return {
    h1, title: deep?.title || localTitle(h1),
    description: deep?.metaDesc
      || (agencies.length > 1 ? namedDescription(h1 + ': ', '. Se vad de gör, vad det kostar och vad du bör fråga.', agencies) : undefined)
      || 'Jämför byråer inom ' + field + ' i ' + city.name + '. Se prisexempel, kompetenser och vad du bör fråga om innan du beställer.',
    intro, sections, faq, directoryHeading: 'Byråer inom ' + field + ' i ' + city.name,
    updated: localListingsChecked(city.slug, service.slug),
    nearbyLinks: getNearbyCities(city.slug, 3).map(other => ({ label: term + ' i ' + other.name, href: '/byraer/' + other.slug + '/' + service.slug })),
  }
}
