import { useAgencyDirectory } from './useAgencyDirectory'
import { builtProfiles, localAgencies } from '@/lib/localAgencies'
import { getCityBySlug, getCategoryBySlug } from '@/lib/seoAgencyData'

export function useLocalAgencies(citySlug: string, serviceSlug?: string) {
  const city = getCityBySlug(citySlug)
  const category = getCategoryBySlug(serviceSlug || '')
  const directory = useAgencyDirectory({ city: city?.name, category: category?.dbCategory })
  const profiles = directory.loading || directory.error ? builtProfiles : directory.agencies.map(agency => ({
    slug: agency.slug || '', company_name: agency.profiles?.company_name || '', city: agency.profiles?.city || '',
    bio: agency.bio, categories: agency.categories || [], avg_rating: agency.avg_rating,
  }))
  return { ...directory, listings: localAgencies(citySlug, serviceSlug, profiles) }
}
