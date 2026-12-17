import { builtProfiles, localAgencies } from './localAgencies'
import { SERVICE_CATEGORIES } from './seoCities'
import { shouldIndexPublicAgency } from './seoAgencyProfile'

export const shouldIndexCityService = (city: string, service: string, profiles = builtProfiles): boolean =>
  SERVICE_CATEGORIES.some(category => category.slug === service)
    // Similar company names do not merge visible profiles, but do not inflate
    // the minimum business count for an indexable city/service page either.
    && new Set(localAgencies(city, service, profiles.filter(shouldIndexPublicAgency))
      .map(agency => agency.name.trim().toLocaleLowerCase('sv').replace(/\s+ab$/, ''))).size >= 3
