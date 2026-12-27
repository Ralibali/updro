import { CITIES } from './seoCities'

import { CATEGORY_BY_SLUG } from './constants'
import { isExcludedPublicAgency, isUpdroOperatorAgency } from './agencyPublicTrust'

export interface PublicProfile {
  slug: string
  company_name: string
  city: string
  categories: string[]
  bio: string | null
  avg_rating?: number | null
}

declare const __UPDRO_LOCAL_PROFILES__: PublicProfile[]
export const builtProfiles: PublicProfile[] = typeof __UPDRO_LOCAL_PROFILES__ === 'undefined' ? [] : __UPDRO_LOCAL_PROFILES__.filter(profile => !isExcludedPublicAgency(profile))

export interface LocalAgency {
  name: string
  href: string
  description: string
  profile: boolean
  operatorOwned?: boolean
  rating?: number | null | undefined
}

interface EditorialAgency {
  name: string
  cities: string[]
  services: string[]
  description: string
  href: string
  /** Day we last read the office and services on the agency's own website. */
  checked?: string
}

// Each link points to the agency's own description of its services or office.
// Add an agency only when its own website names an office in the city. Many agencies publish a
// page per city without being there.
const editorial: EditorialAgency[] = [
  { name: 'Affärsdesign', cities: ['jonkoping'], services: ['webbutveckling', 'seo', 'digital-marknadsforing'], description: 'Har kontor på Gjuterigatan och arbetar med webbproduktion, innehåll och sökmotoroptimering.', href: 'https://www.affarsdesign.se/' },
  { name: 'Kreofix', cities: ['jonkoping'], services: ['webbutveckling', 'ehandel', 'seo'], description: 'Bygger webbplatser och webbutiker. Erbjuder även sökmotoroptimering och löpande webbförvaltning.', href: 'https://kreofix.se/om' },
  { name: 'Digiwise', cities: ['vasteras'], services: ['google-ads', 'digital-marknadsforing'], description: 'Arbetar med Google Ads för företag som vill nå nya kunder eller öka försäljningen. Skriver att byrån är certifierad av Google.', href: 'https://digiwise.se/tjanster/google-ads/' },
  { name: 'QuickNet', cities: ['vasteras', 'eskilstuna'], services: ['google-ads', 'digital-marknadsforing', 'webbutveckling'], description: 'Bygger hemsidor och sköter annonser i Googles sökresultat, på YouTube och i Googles annonsnätverk. Har kontor i Västerås och Eskilstuna och uppger att byrån är Google Partner.', href: 'https://quicknet.se/marknadsforing/sokmotorer/google-ads/' },
  { name: 'Werklig', cities: ['vasteras'], services: ['google-ads', 'digital-marknadsforing', 'webbutveckling', 'grafisk-design'], description: 'Kombinerar annonsering på Google och i sociala medier med webbproduktion och grafisk identitet.', href: 'https://werklig.se/' },
  { name: 'AV Group', cities: ['goteborg'], services: ['webbutveckling', 'ehandel'], description: 'Bygger webbplatser, WooCommerce-butiker och konfiguratorer och kopplar produktdata till affärssystem.', href: 'https://www.avgroup.se/webbyra-goteborg/' },
  { name: 'Solvd', cities: ['goteborg'], services: ['webbutveckling', 'ehandel'], description: 'Utvecklar och förvaltar WooCommerce-butiker. Erbjuder hjälp med drift och webbprestanda.', href: 'https://solvd.se/' },
  { name: 'Grebban', cities: ['goteborg', 'stockholm'], services: ['ehandel', 'webbutveckling', 'ux-ui-design'], description: 'Designar och utvecklar e-handelslösningar och arbetar med butikens användarupplevelse.', href: 'https://www.grebban.com/about/' },
  { name: 'Oxys', cities: ['stockholm'], services: ['webbutveckling', 'ehandel'], description: 'Bygger och förvaltar webbplatser, appar och e-handel, bland annat med Drupal och WordPress.', href: 'https://www.oxys.se/' },
  { name: 'Camido', cities: ['stockholm'], services: ['webbutveckling', 'ehandel'], description: 'Arbetar med WordPress, e-handel och intranät samt drift och vidareutveckling.', href: 'https://camido.se/' },
  { name: 'Wilson Creative', cities: ['kalmar', 'stockholm'], services: ['webbutveckling', 'ehandel', 'ux-ui-design'], description: 'Kombinerar UX-design, webbutveckling och e-handel från sina kontor i Kalmar och Stockholm.', href: 'https://www.wilsoncreative.se/' },
  { name: 'Webready', cities: ['kalmar'], services: ['webbutveckling'], description: 'Utvecklar webbplatser, interna system och appar och hjälper till med automatisering.', href: 'https://webready.se/' },
  { name: 'MVSolutions', cities: ['kalmar'], services: ['webbutveckling'], description: 'Webbyrå som bygger hemsidor och AI-lösningar i Kalmar.', href: 'https://www.mvsolutions.se/' },
  { name: 'Edelström Design', cities: ['stockholm'], services: ['grafisk-design'], description: 'Grafisk designstudio som arbetar med visuell kommunikation, form och art direction.', href: 'https://edelstromdesign.se/om/' },
  { name: 'Nkel', cities: ['stockholm'], services: ['grafisk-design'], description: 'Arbetar med varumärkesstrategi, namngivning och grafiska identiteter.', href: 'https://www.nkel.se/designbyra' },
  { name: 'Shiny Happy People', cities: ['stockholm'], services: ['grafisk-design'], description: 'Tar fram visuell identitet och grafisk design för varumärken.', href: 'https://www.shinyhappypeople.se/design' },
  { name: 'Digitalpartner', cities: ['orebro'], services: ['digital-marknadsforing', 'webbutveckling'], description: 'Bygger sökmotoranpassade webbplatser och arbetar med digitala marknadsföringskampanjer.', href: 'https://www.digitalpartner.se/orter/orebro/marknadsforingsbyra-orebro/' },
  { name: 'Impera', cities: ['orebro'], services: ['digital-marknadsforing', 'seo'], description: 'Arbetar med digital tillväxt för företag, med kompetens inom bland annat SEO och CRM.', href: 'https://impera.se/kontakta-oss/' },
  { name: 'Inkreo', cities: ['orebro'], services: ['digital-marknadsforing', 'seo', 'google-ads'], description: 'Kommunikationsbyrå med tjänster inom Google-annonsering, sökmotoroptimering och webbanalys.', href: 'https://www.inkreo.se/' },
  { name: 'OH Solutions', cities: ['norrkoping'], services: ['seo', 'webbutveckling'], description: 'Arbetar med webbdesign, sökmotoroptimering och digitala system.', href: 'https://ohsolutions.se/' },
  { name: 'Rawdesigns', cities: ['norrkoping'], services: ['seo', 'google-ads', 'digital-marknadsforing'], description: 'Arbetar med sökordsanalys, organiskt sök och annonsering utifrån företagets affärsmål.', href: 'https://rawdesigns.se/sokmotoroptimering/' },
  { name: 'WebbExpress', cities: ['norrkoping'], services: ['seo', 'webbutveckling'], description: 'Utvecklar anpassade webbplatser och hjälper företag med sökmotoroptimering.', href: 'https://webbexpress.se/' },
  { name: 'Hildegun', cities: ['lund'], services: ['digital-marknadsforing'], description: 'B2B-byrå som arbetat med positionering, marknadsföring och försäljning för IT-företaget Ascend it.', href: 'https://hildegun.se/case/ascend-it' },
  { name: 'Bergholm Marketing', cities: ['lund'], services: ['digital-marknadsforing', 'webbutveckling'], description: 'Arbetar med B2B-webbplatser, digitala kampanjer och grafiska profiler.', href: 'https://bergholmmarketing.com/vilka-vi-ar/' },
  { name: 'Kanban Marketing', cities: ['lund'], services: ['digital-marknadsforing'], description: 'Tar fram digital och tryckt B2B-kommunikation i samarbete med specialister i Lund.', href: 'https://kanban.se/kontakt/' },
  { name: 'Avabrava', cities: ['lund'], services: ['webbutveckling', 'ehandel'], description: 'Digital byrå i Lund med tjänster inom webb, strategi och e-handel.', href: 'https://avabrava.se/om-oss/' },
  { name: 'Toxic', cities: ['jonkoping', 'goteborg', 'boras'], services: ['webbutveckling', 'ehandel', 'digital-marknadsforing', 'seo', 'google-ads'], description: 'Utvecklar webbplatser, kundportaler och e-handel med koppling till affärssystem. Arbetar även med SEO och Google Ads.', href: 'https://www.toxic.se/', checked: '2026-12-22' },
  { name: 'Mild', cities: ['stockholm', 'goteborg', 'malmo', 'jonkoping'], services: ['webbutveckling', 'ehandel', 'seo', 'google-ads', 'digital-marknadsforing', 'ux-ui-design'], description: 'Arbetar med webb, e-handel, SEO, Google Ads och design från kontor i Stockholm, Göteborg, Malmö och Jönköping.', href: 'https://www.mild.se/kontakt/', checked: '2026-12-22' },
  { name: 'Cyntora', cities: ['norrkoping'], services: ['digital-marknadsforing', 'seo', 'google-ads'], description: 'Sköter SEO och annonser på Google och i sociala medier från kontoret på Drottninggatan. Ingår i Angry Creative.', href: 'https://cyntora.se/', checked: '2026-12-22' },
  { name: 'Aied Marketing', cities: ['norrkoping'], services: ['google-ads', 'digital-marknadsforing'], description: 'Startade i Norrköping 2023. Arbetar med Google Ads, analys och annan digital marknadsföring.', href: 'https://aied.se/google-ads-norrkoping/', checked: '2026-12-22' },
  { name: 'Proud Media', cities: ['norrkoping', 'linkoping'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Bygger hemsidor och sköter SEO och Google Ads. Har adress i både Norrköping och Linköping.', href: 'https://proudmedia.se/kontakt/', checked: '2026-12-22' },
  { name: 'SEO Inc', cities: ['linkoping', 'norrkoping'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Bygger webbplatser och arbetar med sökmotoroptimering och annonsering. Har adress både i Linköping och i Norrköping.', href: 'https://seoinc.se/webbyra/', checked: '2026-12-23' },
  { name: 'Bishop', cities: ['norrkoping', 'vaxjo'], services: ['webbutveckling'], description: 'Utvecklar webbplatser i WordPress. Systerbolaget Cyntora tar hand om marknadsföringen.', href: 'https://www.bishop.se/digital-marknadsforing/' },
  { name: 'Getonnet', cities: ['linkoping'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Bygger hemsidor och sköter SEO och Google Ads från kontoret på Teknikringen. Varje kund får en egen kontaktperson.', href: 'https://getonnet.se/', checked: '2026-12-22' },
  { name: 'Pixil', cities: ['linkoping', 'stockholm'], services: ['google-ads', 'webbutveckling', 'digital-marknadsforing'], description: 'Arbetar med Google Ads och webb. Har kontor på Stora Torget i Linköping och på Kungsgatan i Stockholm.', href: 'https://www.pixil.se/google-ads-byra', checked: '2026-12-22' },
  { name: 'Pineberry', cities: ['stockholm'], services: ['google-ads', 'seo', 'digital-marknadsforing'], description: 'Arbetar med SEO och sökannonser från kontoret vid Slussen. Annonskontot står på kunden, inte på byrån.', href: 'https://www.pineberry.com/google-ads/', checked: '2026-12-22' },
  { name: 'Be Better Online', cities: ['stockholm', 'goteborg'], services: ['google-ads', 'seo', 'digital-marknadsforing'], description: 'Sköter Google Ads, annonser i sociala medier, spårning och SEO. Finns på Västerlånggatan i Stockholm och i Göteborg.', href: 'https://bbo.se/google-ads-byra-stockholm/', checked: '2026-12-22' },
  { name: '360Agency', cities: ['stockholm', 'goteborg'], services: ['google-ads', 'digital-marknadsforing'], description: 'Inriktad på Googles annonser: sök, Shopping, Performance Max och YouTube. Har kontor i Stockholm och Göteborg.', href: 'https://googleads.se/', checked: '2026-12-22' },
  { name: 'Avantime', cities: ['stockholm', 'orebro'], services: ['google-ads'], description: 'Sköter annonser på Google och Bing. Har kontor på Sibyllegatan i Stockholm och på Gamla Gatan i Örebro.', href: 'https://avantime.se/tjanster/google-ads-byra', checked: '2026-12-22' },
  { name: 'Frankly Media', cities: ['stockholm', 'goteborg'], services: ['google-ads', 'seo', 'webbutveckling', 'digital-marknadsforing'], description: 'Arbetar med SEO, annonsering och webbutveckling. Har kontor på David Bagares gata i Stockholm och vid Heurlins plats i Göteborg.', href: 'https://franklymedia.nu/kontakt/', checked: '2026-12-22' },
  { name: 'Raqs', cities: ['stockholm'], services: ['seo', 'google-ads', 'webbutveckling'], description: 'SEO-byrå på Sankt Paulsgatan som även bygger hemsidor och sköter Google Ads.', href: 'https://raqs.nu/google-ads', checked: '2026-12-22' },
  { name: 'Awave', cities: ['stockholm'], services: ['webbutveckling', 'ehandel', 'seo', 'ux-ui-design'], description: 'Bygger och förvaltar webbplatser, e-handel och intranät. Ingår i byrågruppen iO.', href: 'https://www.awave.se/', checked: '2026-12-22' },
  { name: 'Mera Kommunikation', cities: ['umea'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing', 'apputveckling', 'grafisk-design'], description: 'Digital byrå på Storgatan som samlar webb, appar, SEO, Google Ads och grafisk design.', href: 'https://merakommunikation.se/', checked: '2026-12-22' },
  { name: 'Webcomm', cities: ['umea'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Liten digital byrå i Holmsund med SEO, Google Ads, webbdesign och mätning.', href: 'https://webcomm.digital/', checked: '2026-12-22' },
  { name: 'Digital Island', cities: ['uppsala'], services: ['webbutveckling', 'ehandel', 'seo', 'google-ads', 'grafisk-design'], description: 'Bygger hemsidor och e-handel från Salagatan sedan 2016. Arbetar även med grafisk design, SEO och annonser.', href: 'https://digitalisland.se/webbyra-uppsala/', checked: '2026-12-22' },
  { name: 'Libom Webblåda', cities: ['uppsala'], services: ['webbutveckling', 'seo', 'grafisk-design'], description: 'Liten webbyrå på Björkgatan. Bygger hemsidor i WordPress och arbetar med SEO och grafisk design.', href: 'https://libom.se/', checked: '2026-12-22' },
  { name: 'Red Onion', cities: ['uppsala'], services: ['webbutveckling', 'ux-ui-design'], description: 'Bygger webbplatser och webbappar och formger gränssnitt från Börjegatan.', href: 'https://redonion.se/', checked: '2026-12-23' },
  { name: 'Wasabi Web', cities: ['uppsala'], services: ['webbutveckling', 'ehandel', 'seo', 'google-ads', 'digital-marknadsforing', 'grafisk-design'], description: 'Bygger webbplatser i WordPress och butiker i Shopify från Kungsängsgatan. Arbetar även med SEO och Google Ads.', href: 'https://wasabiweb.se/kontakta-webbyran/', checked: '2026-12-23' },
  { name: 'Alectiv', cities: ['malmo'], services: ['webbutveckling', 'apputveckling', 'ehandel', 'seo', 'digital-marknadsforing', 'ux-ui-design'], description: 'Bygger webbplatser, appar och e-handel och arbetar med digital marknadsföring. Har studio på Pulpetgatan.', href: 'https://alectiv.com/sv/digital-byra-malmo', checked: '2026-12-22' },
  { name: 'SearchFlow', cities: ['malmo'], services: ['digital-marknadsforing', 'seo', 'google-ads', 'webbutveckling', 'ehandel'], description: 'Arbetar med SEO, Google Ads, innehåll, hemsidor och e-handel från kontoret på Husargatan.', href: 'https://searchflow.se/', checked: '2026-12-22' },
  { name: 'INKA', cities: ['malmo'], services: ['webbutveckling', 'ehandel', 'ux-ui-design', 'grafisk-design'], description: 'Webbyrå sedan 1999 för B2B-företag och större organisationer. Har kontor på Norra Skolgatan.', href: 'https://www.inka.se/', checked: '2026-12-22' },
  { name: 'Bravissimo Agency', cities: ['malmo'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Bygger hemsidor och arbetar med SEO, sökannonser och sociala medier från Adelgatan.', href: 'https://www.bravissimo.se/webbyra-malmo/', checked: '2026-12-22' },
  { name: 'Sunbird', cities: ['malmo'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Digital byrå på Skomakaregatan med webb, SEO, Google Ads och sociala medier.', href: 'https://sunbird.se/digital-byra/', checked: '2026-12-22' },
  { name: 'Bombayworks', cities: ['stockholm', 'malmo'], services: ['webbutveckling', 'ux-ui-design', 'digital-marknadsforing'], description: 'Utvecklar digitala tjänster med team för strategi, UX och utveckling. Har kontor på Sveavägen i Stockholm och Norra Vallgatan i Malmö.', href: 'https://bombayworks.se/vart-erbjudande', checked: '2026-12-23' },
  { name: 'Finemanget', cities: ['orebro'], services: ['webbutveckling', 'seo'], description: 'Bygger webbplatser i React, WordPress och Shopify från Örebro. SEO ingår i bygget.', href: 'https://finemanget.se/webbyra-orebro', checked: '2026-12-23' },
  { name: 'Daniel Östman Webb', cities: ['orebro'], services: ['webbutveckling', 'ehandel', 'seo', 'ux-ui-design'], description: 'Webbyrå på Älvtomtagatan. Bygger webbplatser och butiker i WordPress, WooCommerce och Shopify och arbetar med SEO och UX.', href: 'https://www.danielostman.se/', checked: '2026-12-23' },
  { name: 'Lönsam Tillväxt', cities: ['orebro'], services: ['seo', 'google-ads', 'digital-marknadsforing'], description: 'Arbetar med SEO, sökannonser och annonser i sociala medier från kontoret på Nygatan.', href: 'https://lonsamtillvaxt.se/seo/', checked: '2026-12-23' },
  { name: 'Lund Media Group', cities: ['lund'], services: ['webbutveckling', 'ehandel', 'grafisk-design'], description: 'Bygger hemsidor i WordPress och butiker i WooCommerce sedan 2009. Tar även fram grafisk profil.', href: 'https://lundmediagroup.se/', checked: '2026-12-23' },
  { name: 'HDL Agency', cities: ['helsingborg'], services: ['webbutveckling', 'ehandel'], description: 'Bygger webb, e-handel och AI-funktioner till fast pris från Brogatan.', href: 'https://hdlagency.se/digitalbyra-helsingborg/', checked: '2026-12-23' },
  { name: 'Webify Creative', cities: ['helsingborg'], services: ['webbutveckling', 'ehandel', 'seo', 'ux-ui-design'], description: 'Webbyrå på Lägervägen med webbdesign i WordPress, e-handel och sökmotoroptimering.', href: 'https://webifycreative.se/', checked: '2026-12-23' },
  { name: 'Buildahome', cities: ['helsingborg'], services: ['webbutveckling', 'seo', 'digital-marknadsforing'], description: 'Arbetar med webbdesign, SEO och digital marknadsföring från Grenadjärgatan.', href: 'https://buildahome.se/webbyra-helsingborg/', checked: '2026-12-23' },
  { name: 'Haus', cities: ['stockholm', 'vasteras'], services: ['webbutveckling', 'ux-ui-design', 'digital-marknadsforing'], description: 'Samlar webb, UX, reklam, film och AI. Har kontor på Söder Mälarstrand i Stockholm och på Sigurdsgatan i Västerås.', href: 'https://www.haus.se/om-oss/kontakta-oss/', checked: '2026-12-23' },
  { name: 'Depo Studio', cities: ['vasteras'], services: ['webbutveckling', 'seo'], description: 'Bygger hemsidor mot månadsavgift och arbetar med SEO från Västerås.', href: 'https://depostudio.se/', checked: '2026-12-23' },
  { name: 'Kemero', cities: ['vasteras'], services: ['webbutveckling', 'seo'], description: 'Webbyrå i Västerås som bygger hemsidor och säljer SEO till fast månadspris.', href: 'https://kemero.se/seo-vasteras', checked: '2026-12-23' },
  { name: 'Andörja', cities: ['umea'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Arbetar med hemsidor, SEO, innehåll och Google Ads. Finns i Umeå och Bollnäs.', href: 'https://www.andorja.se/webbyra-umea/', checked: '2026-12-23' },
  { name: 'Intervaro', cities: ['malmo'], services: ['webbutveckling', 'ehandel'], description: 'Bygger webbplatser och e-handel från kontoret på Kärleksgatan.', href: 'https://intervaro.se/', checked: '2026-12-23' },
  { name: 'Modhs', cities: ['jonkoping'], services: ['webbutveckling', 'seo', 'digital-marknadsforing'], description: 'Planerar, formger och bygger webbplatser i WordPress från kontoret i Jönköping. Arbetar även med SEO.', href: 'https://modhs.se/', checked: '2026-12-23' },
  { name: 'Torggruppen', cities: ['halmstad'], services: ['webbutveckling', 'seo', 'google-ads', 'digital-marknadsforing'], description: 'Arbetar med hemsidor, SEO och annonser sedan 2005. Har kontor på Kristian IV:s väg.', href: 'https://torggruppen.se/', checked: '2026-12-22' },
]

/** Latest day we checked an editorial listing in the city, for "last updated" and the sitemap. */
export const localListingsChecked = (citySlug: string, serviceSlug?: string): string | undefined =>
  editorial.filter(item => item.cities.includes(citySlug) && (!serviceSlug || item.services.includes(serviceSlug)))
    .flatMap(item => item.checked ?? []).sort().at(-1)

const nameKey = (name: string) => name.trim().toLocaleLowerCase('sv').replace(/\s+ab$/, '')

export function localAgencies(citySlug: string, serviceSlug?: string, profiles = builtProfiles): LocalAgency[] {
  const city = CITIES.find(item => item.slug === citySlug)
  if (!city) return []
  const category = serviceSlug ? CATEGORY_BY_SLUG[serviceSlug] : undefined
  const entries = new Map<string, LocalAgency>()
  for (const item of editorial) {
    if (!item.cities.includes(citySlug) || (serviceSlug && !item.services.includes(serviceSlug))) continue
    entries.set('editorial:' + nameKey(item.name), { name: item.name, description: item.description, href: item.href, profile: false })
  }
  for (const row of profiles) {
    if (isExcludedPublicAgency(row)) continue
    if (row.city.trim().toLocaleLowerCase('sv') !== city.name.toLocaleLowerCase('sv')) continue
    if (serviceSlug && (!category || !row.categories.includes(category))) continue
    if (!row.company_name.trim() || !/^[\w-]+$/.test(row.slug)) continue
    // Keep distinct registered profiles. A shared display name is not proof
    // that two registrations belong to the same legal business.
    const key = 'profile:' + row.slug
    entries.delete('editorial:' + nameKey(row.company_name))
    const bio = row.bio?.trim().replace(/\s+/g, ' ')
    const description = bio && bio.length > 200 ? bio.slice(0, 197).replace(/\s+\S*$/, '') + '…' : bio
    entries.set(key, {
      name: row.company_name.trim(), href: '/byra/' + row.slug, profile: true, rating: row.avg_rating,
      operatorOwned: isUpdroOperatorAgency(row),
      description: description || row.categories.join(', '),
    })
  }
  return [...entries.values()].sort((a, b) => Number(b.profile) - Number(a.profile) || a.name.localeCompare(b.name, 'sv'))
}
