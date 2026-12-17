import { setTimeout as delay } from 'node:timers/promises'
import type { PublicProfile } from '../src/lib/localAgencies'
import type { ArticlePage } from '../src/lib/seoArticles'
import { publicArticle } from '../src/lib/seoArticleContent'
import { isExcludedPublicAgency, isPublicAgencySlug } from '../src/lib/agencyPublicTrust'

async function readPublicRows<T>(url: URL, anonKey: string): Promise<T[]> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { apikey: anonKey, Authorization: 'Bearer ' + anonKey }, signal: AbortSignal.timeout(15000) })
      if (!res.ok) throw new Error('Public content request failed for ' + url.pathname + ' (HTTP ' + res.status + ')')
      const rows = await res.json()
      if (!Array.isArray(rows)) throw new Error('Invalid response for ' + url.pathname)
      return rows as T[]
    } catch (error) {
      if (attempt === 3) throw error
      await delay(attempt * 500)
    }
  }
}

/** Publish only business fields exposed by the anonymous directory RPC. */
export async function fetchPublicProfiles(origin: string, anonKey: string): Promise<PublicProfile[]> {
  const url = new URL('/rest/v1/rpc/get_public_agencies', origin)
  url.searchParams.set('select', 'company_name,slug,city,categories,bio,avg_rating')
  url.searchParams.set('order', 'slug.asc')
  const pageSize = 100
  url.searchParams.set('limit', String(pageSize))
  const profiles: PublicProfile[] = []
  for (let offset = 0; ; offset += pageSize) {
    url.searchParams.set('offset', String(offset))
    const page = await readPublicRows<PublicProfile>(url, anonKey)
    for (const row of page) {
      if (typeof row?.company_name !== 'string' || !row.company_name.trim() || !isPublicAgencySlug(row.slug) || !Array.isArray(row.categories) || isExcludedPublicAgency(row)) continue
      profiles.push({
        company_name: row.company_name.trim(), slug: row.slug,
        city: typeof row.city === 'string' ? row.city.trim() : '',
        categories: row.categories.filter((category): category is string => typeof category === 'string'),
        bio: typeof row.bio === 'string' ? row.bio : null,
        avg_rating: typeof row.avg_rating === 'number' ? row.avg_rating : null,
      })
    }
    if (page.length < pageSize) return profiles
  }
}

export async function fetchPublishedArticles(origin: string, anonKey: string): Promise<ArticlePage[]> {
  const url = new URL('/rest/v1/articles', origin)
  url.searchParams.set('status', 'eq.published')
  url.searchParams.set('select', 'slug,h1,intro,category,meta_title,meta_desc,published_date,updated_date,article_type,sections,faq,related_links')
  url.searchParams.set('order', 'slug.asc')
  const pageSize = 100
  url.searchParams.set('limit', String(pageSize))
  const articles: ArticlePage[] = []
  for (let offset = 0; ; offset += pageSize) {
    url.searchParams.set('offset', String(offset))
    const page = await readPublicRows<Record<string, unknown>>(url, anonKey)
    for (const row of page) {
      const article = publicArticle(row)
      if (article) articles.push(article)
    }
    if (page.length < pageSize) return articles
  }
}
