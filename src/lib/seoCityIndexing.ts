import { builtProfiles, localAgencies } from './localAgencies'
import { SERVICE_CATEGORIES } from './seoCities'
import { shouldIndexPublicAgency } from './seoAgencyProfile'

export const shouldIndexCityService = (city: string, service: string, profiles = builtProfiles): boolean =>
  SERVICE_CATEGORIES.some(category => category.slug === service)
    && localAgencies(city, service, profiles.filter(shouldIndexPublicAgency)).length >= 3
