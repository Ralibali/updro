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

const buyingAdvice: Record<string, string> = {
  seo: 'Ange vilka tjänster och orter ni vill synas för. Be byrån skilja på tekniska åtgärder, innehållsproduktion och uppföljning av förfrågningar från sök.',
  webbutveckling: 'Beskriv vad besökaren ska kunna göra på webbplatsen. Be om separata priser för bygge, innehållsflytt och underhåll efter lansering.',
  ehandel: 'Ange antal produkter, plattform och kopplingar till lager och betalning. Be byrån specificera migrering, testköp och löpande avgifter.',
  'digital-marknadsforing': 'Beskriv målgruppen och vad en ny kund är värd för er. Be om en uppdelning mellan annonsbudget, produktion och byråarvode.',
  apputveckling: 'Lista vad användaren behöver kunna göra i den första versionen. Fråga vilka plattformar, tester och uppdateringar som ingår.',
  'grafisk-design': 'Ange vilka format och kanaler materialet ska fungera i. Be om antal korrekturrundor, leverans av originalfiler och villkor för användning.',
  'google-ads': 'Beskriv vad som räknas som en affär och vilken månadsbudget ni har. Be om separata belopp för annonser, spårning och byråns arbete.',
  'e-postmarknadsforing': 'Ange er e-postplattform och vilka utskick som ska automatiseras. Fråga vem som skriver texterna och hur flödena testas före start.',
  'analys-data': 'Lista de beslut rapporteringen ska hjälpa er fatta. Be byrån specificera datakällor, mätpunkter och hur ni kontrollerar att siffrorna stämmer.',
  'ux-ui-design': 'Beskriv var användarna kör fast. Fråga vilka användartester, prototyper och underlag till utvecklarna som ingår i leveransen.',
}

export const categoryAdvice = (slug: string) => buyingAdvice[slug] ?? 'Beskriv vad ni vill uppnå, vad som ska levereras och när det behöver vara klart.'
export const categoryMeta = (slug: string, name: string) =>
  `${categoryAgencyLabel(slug, name)} i Sverige. Jämför profiler och se vad du bör ange i uppdraget. Beskriv ditt projekt gratis för att få upp till tre offerter.`
