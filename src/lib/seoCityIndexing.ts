import { localAgencies, type PublicProfile } from './localAgencies'
import { SERVICE_CATEGORIES } from './seoCities'

export const shouldIndexCityService = (city: string, service: string, profiles?: PublicProfile[]): boolean =>
  SERVICE_CATEGORIES.some(category => category.slug === service) && localAgencies(city, service, profiles).length >= 3
