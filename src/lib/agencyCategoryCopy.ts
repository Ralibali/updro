const CATEGORY_AGENCY_LABEL: Record<string, string> = {
  'webbutveckling': 'Webbutvecklingsbyråer',
  'seo': 'SEO-byråer',
  'ehandel': 'E-handelsbyråer',
  'digital-marknadsforing': 'Digitala marknadsföringsbyråer',
  'apputveckling': 'Apputvecklingsbyråer',
  'grafisk-design': 'Designbyråer',
  'google-ads': 'Google Ads-byråer',
  'e-postmarknadsforing': 'Byråer för e-postmarknadsföring',
  'analys-data': 'Analys- och databyråer',
  'ux-ui-design': 'UX- och UI-byråer',
}

export const categoryAgencyLabel = (slug: string, name: string): string =>
  CATEGORY_AGENCY_LABEL[slug] ?? `${name}-byråer`

const buyingAdvice: Record<string, { brief: string; compare: string }> = {
  seo: { brief: 'Ange vilka tjänster och orter ni vill synas för.', compare: 'Be byrån skilja på tekniska åtgärder, innehållsproduktion och uppföljning av förfrågningar från sök.' },
  webbutveckling: { brief: 'Beskriv vad besökaren ska kunna göra på webbplatsen.', compare: 'Be om separata priser för bygge, innehållsflytt och underhåll efter lansering.' },
  ehandel: { brief: 'Ange antal produkter, plattform och kopplingar till lager och betalning.', compare: 'Be byrån specificera migrering, testköp och löpande avgifter.' },
  'digital-marknadsforing': { brief: 'Beskriv målgruppen och vad en ny kund är värd för er.', compare: 'Be om en uppdelning mellan annonsbudget, produktion och byråarvode.' },
  apputveckling: { brief: 'Lista vad användaren behöver kunna göra i den första versionen.', compare: 'Fråga vilka plattformar, tester och uppdateringar som ingår.' },
  'grafisk-design': { brief: 'Ange vilka format och kanaler materialet ska fungera i.', compare: 'Be om antal korrekturrundor, leverans av originalfiler och villkor för användning.' },
  'google-ads': { brief: 'Beskriv vad som räknas som en affär och vilken månadsbudget ni har.', compare: 'Be om separata belopp för annonser, spårning och byråns arbete.' },
  'e-postmarknadsforing': { brief: 'Ange er e-postplattform och vilka utskick som ska automatiseras.', compare: 'Fråga vem som skriver texterna och hur flödena testas före start.' },
  'analys-data': { brief: 'Lista de beslut rapporteringen ska hjälpa er fatta.', compare: 'Be byrån specificera datakällor, mätpunkter och hur ni kontrollerar att siffrorna stämmer.' },
  'ux-ui-design': { brief: 'Beskriv var användarna kör fast.', compare: 'Fråga vilka användartester, prototyper och underlag till utvecklarna som ingår i leveransen.' },
}

export const categoryAdvice = (slug: string) => {
  const advice = buyingAdvice[slug]
  return advice ? `${advice.brief} ${advice.compare}` : 'Beskriv vad ni vill uppnå, vad som ska levereras och när det behöver vara klart.'
}

export const categoryMeta = (slug: string, name: string) =>
  `${categoryAgencyLabel(slug, name)} i Sverige. ${buyingAdvice[slug]?.compare ?? 'Jämför profiler och beskriv ditt projekt gratis.'}`

export const uxBuyerQuestion = {
  heading: 'Vilka UX- och UI-byråer i Sverige passar vårt projekt?',
  content: 'Jämför uppdrag med samma användargrupp och produkt som er. Be att få se hur byrån gick från användartest till ändrad design och vilket underlag utvecklarna fick. För e-handel kan ni exempelvis granska ett genomfört kassaflöde.',
}
