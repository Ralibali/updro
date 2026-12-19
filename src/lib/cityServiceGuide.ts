import { categoryAdvice } from './agencyCategoryCopy'
import { getCityCategoryDeep } from './seoCityCategoryContent'
import { getNearbyCities, PRICE_RANGES } from './seoCities'
import { findPriceGuide, guidePriceTable, PRICE_MATRIX } from './priceGuideData'
import type { LocalAgency } from './localAgencies'

const guideSlugs: Record<string, string> = {
  webbutveckling: 'hemsida', ehandel: 'e-handel', seo: 'seo', 'google-ads': 'google-ads',
  apputveckling: 'apputveckling', 'grafisk-design': 'design', 'ux-ui-design': 'ux-webbdesign',
}
const agencyTerms: Record<string, string> = {
  webbutveckling: 'Webbyrå', ehandel: 'E-handelsbyrå', seo: 'SEO-byrå', 'google-ads': 'Google Ads-byrå',
  'digital-marknadsforing': 'Digital byrå', apputveckling: 'Appbyrå', 'grafisk-design': 'Designbyrå',
  'e-postmarknadsforing': 'Byrå för e-postmarknadsföring', 'analys-data': 'Analysbyrå', 'ux-ui-design': 'UX- och UI-byrå',
}
const topics: Record<string, string> = { webbutveckling: 'en webbplats', ehandel: 'en e-handel', seo: 'SEO', 'google-ads': 'Google Ads', 'digital-marknadsforing': 'digital marknadsföring' }

export function directorySummary(agencies: LocalAgency[]) {
  const count = agencies.length
  const members = agencies.filter(agency => agency.profile).length
  if (!count) return 'Vi har ännu ingen lokal byrå i den här jämförelsen.'
  const total = count === 1 ? '1 lokal byrå' : count + ' lokala byråer'
  return members ? 'Här visas ' + total + ', varav ' + members + ' med profil på Updro.' : 'Här visas ' + total + ' med länkar till byråernas egna webbplatser.'
}

export function cityServiceGuide(city: { slug: string; name: string }, service: { slug: string; name: string }, agencies: LocalAgency[]) {
  const deep = getCityCategoryDeep(city.slug, service.slug)
  const term = agencyTerms[service.slug] || 'Byrå för ' + service.name.toLowerCase()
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
  const intro = directorySummary(agencies) + ' ' + priceIntro
  const priceHeading = 'Vad kostar ' + topic + ' i ' + city.name + '?'
  let pricing = guide ? guidePriceTable(guide) + '\n\nRiktvärden för svenska uppdrag från [Updros prisguide](/priser/' + guide.slug + ').'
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
    h1, title: deep?.title || h1 + ' | Updro',
    description: deep?.metaDesc || 'Jämför byråer inom ' + topic + ' i ' + city.name + '. Se prisexempel, kompetenser och vad du bör fråga om innan du beställer.',
    intro, sections, faq, directoryHeading: 'Byråer inom ' + (topics[service.slug] === 'en webbplats' ? 'webbutveckling' : service.name) + ' i ' + city.name,
    nearbyLinks: getNearbyCities(city.slug, 3).map(other => ({ label: term + ' i ' + other.name, href: '/byraer/' + other.slug + '/' + service.slug })),
  }
}
