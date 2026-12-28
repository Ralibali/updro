import { seoLeadPath } from './seoLeadPath'

export interface AgencyFinderPage {
  title: string
  metaDescription: string
  canonical: string
  h1: string
  /** Replaces the shared line above the heading. */
  eyebrow?: string
  serviceType: string
  category: string
  wizardDescription: string
  intro: string
  considerations: string[]
  priceText: string
  relatedLinks?: { label: string; href: string }[]
}

export const AGENCY_FINDER_COPY = {
  eyebrow: 'Gratis offertjämförelse',
  primaryCta: 'Beskriv ditt projekt gratis',
  howItWorks: 'Så fungerar Updro',
  highlights: [
    ['Max tre', 'möjliga offerter'],
    ['Brief', 'granskas först'],
    ['0 kr', 'för beställare'],
  ],
  considerationsHeading: 'Vad bör du jämföra?',
  priceNote: 'Pris är bara en del av beslutet. Kontrollera också omfattning, ansvar, leveranstid, support, rättigheter till material och hur resultatet ska följas upp.',
  stepsHeading: 'Så används Updro',
  steps: [
    'Beskriv behov, budget och önskad start utan att skapa konto.',
    'Updro granskar briefen innan den öppnas för relevanta byråer.',
    'Högst tre byråer kan lämna offert. Du jämför och väljer själv om du vill gå vidare.',
  ],
  closingHeading: 'Få ett bättre beslutsunderlag',
  closingText: 'Beskriv projektet en gång och låt högst tre relevanta byråer visa hur de skulle lösa det.',
  closingCta: 'Starta förfrågan',
} as const

export const WEB_AGENCY_FINDER: AgencyFinderPage = {
  title: 'Hitta en bra webbyrå – fyra frågor att ställa | Updro',
  metaDescription: 'Så hittar du en bra webbyrå. Fyra frågor som visar vad som ingår, vem som äger hemsidan och vad driften kostar, med ett räkneexempel.',
  canonical: 'https://updro.se/hitta-webbyra',
  h1: 'Så hittar du en bra webbyrå',
  eyebrow: 'Välj webbyrå',
  serviceType: 'Webbutveckling',
  category: 'Webbutveckling',
  wizardDescription: 'Vi behöver hjälp av en webbyrå med ',
  intro: 'På Updro kan du jämföra offerter från webbyråer gratis. Du beskriver projektet en gång och kan börja utan konto. Updro granskar förfrågan innan högst tre byråer kan lämna offert. Du väljer själv om du vill gå vidare. En bra webbyrå kan visa en liknande hemsida som den har byggt och säga vem som sköter den i dag. Ställ samma frågor till alla byråer, så kan du jämföra svaren.',
  considerations: [
    'Vilka sidor och funktioner ingår i priset? Vad kostar det extra om ni också skriver texterna?',
    'När kan ni lansera hemsidan? Hur många ändringsrundor ingår och vad tar ni per timme därefter?',
    'Vad ingår i månadsavgiften för drift, uppdateringar och support? Hur lång är bindningstiden?',
    'Vem äger koden och domänen? Vad kostar det att flytta hemsidan om vi byter byrå?',
  ],
  relatedLinks: [
    { label: 'Begär offert från webbyråer', href: '/publicera' },
    { label: 'Jämför offerternas kostnad första året', href: '/verktyg/jamfor-byraofferter' },
    { label: 'Hjälp med hemsida – vad ska du beställa?', href: '/hjalp-med-hemsida' },
    { label: 'Vad kostar en hemsida?', href: '/priser/hemsida' },
    { label: 'Webbutveckling', href: '/webbutveckling' },
  ],
  priceText: 'I det här fiktiva exemplet gäller priserna en hemsida med fem sidor och anges exklusive moms. Byrå A tar 30 000 kr för bygget och 6 000 kr extra för texterna. Byrå B tar 34 000 kr inklusive texter. Båda tar 500 kr i månaden för drift. Med texter och tolv månaders drift kostar A 42 000 kr och B 40 000 kr. Skriver du själv betalar du A 36 000 kr första året. Räkna då också med din egen arbetstid.',
}

export const DIGITAL_AGENCY_FINDER: AgencyFinderPage = {
  title: 'Hitta digital byrå – jämför upp till tre offerter | Updro',
  metaDescription: 'Hitta digital byrå för webb, annonsering, innehåll eller strategi. Beskriv projektet gratis och jämför upp till tre relevanta offerter.',
  canonical: 'https://updro.se/hitta-digital-byra',
  h1: 'Hitta en digital byrå som passar uppdraget',
  serviceType: 'Digital marknadsföring',
  category: 'Digital marknadsföring',
  wizardDescription: 'Vi behöver hjälp av en digital byrå med ',
  intro: 'Digitala byråer kan vara fullservicepartners eller specialister inom exempelvis annonsering, innehåll, design, SEO och konvertering. Updro begränsar varje uppdrag till högst tre offerter för att göra jämförelsen tydligare.',
  considerations: [
    'Om ni behöver en bred partner eller en specialist inom en tydlig kanal eller leverans.',
    'Vilka mål, budgetar, målgrupper och befintliga konton eller system byrån ska arbeta med.',
    'Hur ansvar, rapportering, annonsbudget, materialproduktion och löpande optimering fördelas.',
    'Vilka delar ni äger efter samarbetet: annonskonton, data, målgrupper, innehåll och kreativa filer.',
  ],
  priceText: 'Be varje byrå ange startavgift, månadsarvode och annonsbudget var för sig. För ett år med fast arvode räknar du ihop startavgiften och tolv månadsarvoden. Lägg sedan till annonsbudgeten för samma period. Kontrollera om produktion av bilder och texter ingår.',
  relatedLinks: [
    { label: 'Jämför offerternas kostnad första året', href: '/verktyg/jamfor-byraofferter' },
    { label: 'Vad kostar en Google Ads-byrå?', href: '/priser/google-ads' },
  ],
}

export function agencyFinderPublishUrl(page: Pick<AgencyFinderPage, 'category' | 'wizardDescription'>) {
  return `${seoLeadPath(page.category)}&beskrivning=${encodeURIComponent(page.wizardDescription)}`
}

/** Use the same public guide and enquiry link in the initial document. */
export function agencyFinderStaticContent(page: AgencyFinderPage) {
  const copy = AGENCY_FINDER_COPY
  const publishUrl = agencyFinderPublishUrl(page)
  return {
    path: new URL(page.canonical).pathname,
    title: page.title,
    description: page.metaDescription,
    h1: page.h1,
    intro: page.intro,
    cta: { label: copy.primaryCta, href: publishUrl },
    sections: [
      { heading: page.eyebrow ?? copy.eyebrow, content: copy.highlights.map(([value, label]) => `- ${value} ${label}`).join('\n') },
      { heading: copy.considerationsHeading, content: page.considerations.map(item => `- ${item}`).join('\n') },
      { heading: `Vad kostar ${page.serviceType.toLowerCase()}?`, content: `${page.priceText}\n\n${copy.priceNote}` },
      { heading: copy.stepsHeading, content: copy.steps.map((item, index) => `${index + 1}. ${item}`).join('\n') },
      { heading: copy.closingHeading, content: `${copy.closingText}\n\n[${copy.closingCta}](${publishUrl})` },
    ],
    links: [{ label: copy.howItWorks, href: '/#hur-det-fungerar' }, ...(page.relatedLinks ?? [])],
  }
}
