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
}

// Each link points to the agency's own description of its services or office.
const editorial: EditorialAgency[] = [
  { name: 'Affärsdesign', cities: ['jonkoping'], services: ['webbutveckling', 'seo', 'digital-marknadsforing'], description: 'Har kontor på Gjuterigatan och arbetar med webbproduktion, innehåll och sökmotoroptimering.', href: 'https://www.affarsdesign.se/' },
  { name: 'Kreofix', cities: ['jonkoping'], services: ['webbutveckling', 'ehandel', 'seo'], description: 'Bygger webbplatser och webbutiker. Erbjuder även sökmotoroptimering och löpande webbförvaltning.', href: 'https://kreofix.se/om' },
  { name: 'Toxic', cities: ['jonkoping'], services: ['webbutveckling', 'ehandel', 'digital-marknadsforing'], description: 'Utvecklar webbplatser, kundportaler och e-handelslösningar med koppling till affärssystem.', href: 'https://www.toxic.se/' },
  { name: 'Digiwise', cities: ['vasteras'], services: ['google-ads', 'digital-marknadsforing'], description: 'Arbetar med Google Ads för företag som vill nå nya kunder eller öka försäljningen.', href: 'https://digiwise.se/tjanster/google-ads/' },
  { name: 'QuickNet', cities: ['vasteras'], services: ['google-ads', 'digital-marknadsforing'], description: 'Hjälper företag med annonsering i Googles sökresultat, på YouTube och i Googles annonsnätverk.', href: 'https://quicknet.se/marknadsforing/sokmotorer/google-ads/' },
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
  { name: 'Rawdesigns', cities: ['norrkoping'], services: ['seo', 'google-ads'], description: 'Arbetar med sökordsanalys, organiskt sök och annonsering utifrån företagets affärsmål.', href: 'https://rawdesigns.se/sokmotoroptimering/' },
  { name: 'WebbExpress', cities: ['norrkoping'], services: ['seo', 'webbutveckling'], description: 'Utvecklar anpassade webbplatser och hjälper företag med sökmotoroptimering.', href: 'https://webbexpress.se/' },
  { name: 'Hildegun', cities: ['lund'], services: ['digital-marknadsforing'], description: 'B2B-byrå som arbetat med positionering, marknadsföring och försäljning för IT-företaget Ascend it.', href: 'https://hildegun.se/case/ascend-it' },
  { name: 'Bergholm Marketing', cities: ['lund'], services: ['digital-marknadsforing', 'webbutveckling'], description: 'Arbetar med B2B-webbplatser, digitala kampanjer och grafiska profiler.', href: 'https://bergholmmarketing.com/vilka-vi-ar/' },
  { name: 'Kanban Marketing', cities: ['lund'], services: ['digital-marknadsforing'], description: 'Tar fram digital och tryckt B2B-kommunikation i samarbete med specialister i Lund.', href: 'https://kanban.se/kontakt/' },
  { name: 'Avabrava', cities: ['lund'], services: ['webbutveckling', 'ehandel'], description: 'Digital byrå i Lund med tjänster inom webb, strategi och e-handel.', href: 'https://avabrava.se/om-oss/' },
]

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
