import { isExcludedPublicAgency, isPublicAgencySlug, type PublicAgency } from './agencyPublicTrust'
import { builtProfiles } from './localAgencies'
import { publicArticle } from './seoArticleContent'
import { ARTICLES, type ArticlePage, type ArticleSummary } from './seoArticles'
import { publicSupabaseConfig } from './publicSupabaseConfig'
import { resolveLegacyRedirect } from './seoRedirects'

declare const __UPDRO_BUILD_ARTICLES__: ArticlePage[]

/** "unavailable" means the database did not answer. It never means that the page is gone. */
export type PublicPage<T> = { kind: 'found'; page: T } | { kind: 'missing' } | { kind: 'unavailable' }

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const articleFields = 'slug,h1,intro,category,meta_title,meta_desc,published_date,updated_date,article_type,sections,faq,related_links'
const agencyFields = 'slug,company_name,city,categories,services,bio,avg_rating,review_count,completed_projects,website_url,portfolio_urls,logo_url,cover_url,created_at'

/** Published CMS articles from the build take precedence over source articles with the same slug. */
const knownArticles = (): ArticlePage[] => {
  const cms = typeof __UPDRO_BUILD_ARTICLES__ === 'undefined' ? [] : __UPDRO_BUILD_ARTICLES__
  return [...cms, ...ARTICLES.filter(article => !cms.some(page => page.slug === article.slug))]
    .filter(article => !resolveLegacyRedirect('/artiklar/' + article.slug))
}

async function publicRow(path: string, slug: string, select: string, filters: Record<string, string> = {}) {
  const { origin, key } = publicSupabaseConfig(import.meta.env)
  const url = new URL(path, origin)
  for (const [name, value] of Object.entries({ ...filters, slug: 'eq.' + slug, select, limit: '1' })) url.searchParams.set(name, value)
  const response = await fetch(url, {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
    signal: AbortSignal.timeout(4000),
  })
  if (!response.ok) throw new Error('Public content request failed (HTTP ' + response.status + ')')
  const rows: unknown = await response.json()
  if (!Array.isArray(rows)) throw new Error('Invalid public content response')
  const row: unknown = rows[0]
  if (row === undefined) return null
  if (!row || typeof row !== 'object' || (row as Record<string, unknown>)['slug'] !== slug) throw new Error('Invalid public content row')
  return row as Record<string, unknown>
}

export async function readPublicArticle(slug: string): Promise<PublicPage<ArticlePage>> {
  if (slug.length > 180 || !slugPattern.test(slug)) return { kind: 'missing' }
  const known = knownArticles().find(article => article.slug === slug)
  if (known) return { kind: 'found', page: known }
  try {
    // An article published in the CMS after the latest build.
    const row = await publicRow('/rest/v1/articles', slug, articleFields, { status: 'eq.published' })
    if (!row) return { kind: 'missing' }
    const page = publicArticle(row)
    return page ? { kind: 'found', page } : { kind: 'unavailable' }
  } catch (error) {
    console.error('Article lookup failed', error)
    return { kind: 'unavailable' }
  }
}

/** Every article known at build time, newest first, without the article text. */
export const articleSummaries = (): ArticleSummary[] => knownArticles()
  .map(({ slug, h1, metaTitle, metaDesc, category, publishedDate, updatedDate, type, readTimeMinutes }) =>
    ({ slug, h1, metaTitle, metaDesc, category, publishedDate, updatedDate, type: type ?? 'guide' as const, readTimeMinutes: readTimeMinutes ?? 5 }))
  .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate) || a.slug.localeCompare(b.slug))

const text = (value: unknown) => typeof value === 'string' && value.trim() ? value.trim() : null
const list = (value: unknown) => Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
const count = (value: unknown) => Number.isFinite(Number(value)) ? Number(value) : 0

/** Only business fields that the public directory already shows. */
export function publicAgency(row: Record<string, unknown>): PublicAgency | null {
  const name = text(row['company_name'])
  if (!name || !isPublicAgencySlug(row['slug']) || isExcludedPublicAgency(row)) return null
  return {
    slug: row['slug'], company_name: name, city: text(row['city']),
    categories: list(row['categories']), services: list(row['services']), bio: text(row['bio']),
    avg_rating: count(row['avg_rating']), review_count: count(row['review_count']), completed_projects: count(row['completed_projects']),
    website_url: text(row['website_url']), portfolio_urls: list(row['portfolio_urls']),
    logo_url: text(row['logo_url']), cover_url: text(row['cover_url']), created_at: text(row['created_at']),
  }
}

export async function readPublicAgency(slug: string): Promise<PublicPage<PublicAgency>> {
  if (!isPublicAgencySlug(slug) || isExcludedPublicAgency({ slug })) return { kind: 'missing' }
  try {
    const row = await publicRow('/rest/v1/rpc/get_public_agencies', slug, agencyFields)
    const page = row && publicAgency(row)
    return page ? { kind: 'found', page } : { kind: 'missing' }
  } catch (error) {
    console.error('Agency lookup failed', error)
    // The build has the main fields, so a short database outage does not empty the page.
    const built = builtProfiles.find(profile => profile.slug === slug)
    const page = built && publicAgency({ ...built })
    return page ? { kind: 'found', page } : { kind: 'unavailable' }
  }
}
