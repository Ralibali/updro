import { setTimeout as delay } from 'node:timers/promises'
import type { PublicProfile } from '../src/lib/localAgencies'
import { CITIES } from '../src/lib/seoCities'
import type { ArticlePage } from '../src/lib/seoArticles'
import { timelineSlug, withTimelineAnswer } from '../src/lib/seoTimeline'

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

/** Publish only local business fields exposed by the anonymous directory RPC. */
export async function fetchPublicProfiles(origin: string, anonKey: string): Promise<PublicProfile[]> {
  const url = new URL('/rest/v1/rpc/get_public_agencies', origin)
  url.searchParams.set('select', 'company_name,slug,city,categories,bio,avg_rating')
  url.searchParams.set('order', 'slug.asc')
  const pageSize = 100
  url.searchParams.set('limit', String(pageSize))
  const localCities = new Set(CITIES.map(city => city.name.toLocaleLowerCase('sv')))
  const profiles: PublicProfile[] = []
  for (let offset = 0; ; offset += pageSize) {
    url.searchParams.set('offset', String(offset))
    const page = await readPublicRows<PublicProfile>(url, anonKey)
    for (const row of page) {
      if (row?.company_name && row.slug && localCities.has(row.city?.trim().toLocaleLowerCase('sv')) && Array.isArray(row.categories)) profiles.push(row)
    }
    if (page.length < pageSize) return profiles
  }
}

export async function fetchTimelineArticle(origin: string, anonKey: string) {
  const url = new URL('/rest/v1/articles', origin)
  url.searchParams.set('slug', 'eq.' + timelineSlug)
  url.searchParams.set('status', 'eq.published')
  url.searchParams.set('select', 'slug,h1,intro,category,metaTitle:meta_title,metaDesc:meta_desc,publishedDate:published_date,updatedDate:updated_date,sections,faq,relatedLinks:related_links')
  const articles = await readPublicRows<ArticlePage>(url, anonKey)
  return articles.map(article => withTimelineAnswer({ ...article, sections: article.sections ?? [], faq: article.faq ?? [], relatedLinks: article.relatedLinks ?? [] }))
}
