import { agencyTerm } from './cityServiceGuide'
import { agencyNames, uniqueNames } from './localDirectoryText'
import { localAgencies, type PublicProfile } from './localAgencies'
import { CITIES, SERVICE_CATEGORIES } from './seoCities'
import { shouldIndexCityService } from './seoCityIndexing'

export interface ServiceCityRow {
  label: string
  href: string
  names: string
  count: number
}

/** Agencies for one service, grouped by the city where they have an office. Most agencies first. */
export function serviceByCity(serviceSlug: string, profiles?: PublicProfile[]): ServiceCityRow[] {
  const service = SERVICE_CATEGORIES.find(item => item.slug === serviceSlug)
  if (!service) return []
  return CITIES.map(city => {
    const agencies = localAgencies(city.slug, serviceSlug, profiles)
    return {
      label: agencyTerm(service) + ' i ' + city.name,
      // A page with fewer than three agencies is not a search page, so link to the city instead.
      href: '/byraer/' + city.slug + (shouldIndexCityService(city.slug, serviceSlug, profiles) ? '/' + serviceSlug : ''),
      names: agencyNames(agencies, 4),
      count: uniqueNames(agencies).length,
    }
  }).filter(row => row.count > 0).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'sv'))
}
