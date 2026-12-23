type PublicAgencyIdentity = { slug?: unknown }

/** The business fields a published profile shows. */
export interface PublicAgency {
  slug: string
  company_name: string
  city: string | null
  categories: string[]
  services: string[]
  bio: string | null
  avg_rating: number
  review_count: number
  completed_projects: number
  website_url: string | null
  portfolio_urls: string[]
  logo_url: string | null
  cover_url: string | null
  created_at: string | null
}

/** Matches existing account slugs, including Swedish letters and truncation hyphens. */
export const isPublicAgencySlug = (value: unknown): value is string => typeof value === 'string'
  && value.length <= 180 && /^[a-z0-9åäö](?:[a-z0-9åäö-]*[a-z0-9åäö])?$/u.test(value)

// This exact registration was confirmed as QA data. Do not infer test accounts
// from company names: legitimate businesses can contain words such as "test".
const excludedPublicSlugs = new Set(['test-test-bd4758'])
const agencySlug = (agency: PublicAgencyIdentity) => typeof agency.slug === 'string'
  ? agency.slug.trim().toLocaleLowerCase('sv-SE') : ''

export const isExcludedPublicAgency = (agency: PublicAgencyIdentity): boolean =>
  excludedPublicSlugs.has(agencySlug(agency))

export const isUpdroOperatorAgency = (agency: PublicAgencyIdentity): boolean =>
  agencySlug(agency) === 'aurora-media-ab'

export const UPDRO_OPERATOR_DISCLOSURE = 'Aurora Media AB driver Updro och erbjuder också byråtjänster.'
export const EDITORIAL_AGENCY_DISCLOSURE = 'Redaktionella listningar länkar till byråernas egna webbplatser. Listningen innebär inte att byrån är ansluten till eller granskad av Updro.'
