import { ARTICLES } from '../src/lib/seoArticles'
import { CITIES } from '../src/lib/seoCities'
import { isExcludedPublicAgency, isPublicAgencySlug } from '../src/lib/agencyPublicTrust'
import { publicSupabaseConfig } from '../src/lib/publicSupabaseConfig'

type Decision = { kind: 'pass'; canonical?: string } | { kind: 'redirect'; pathname: string } | { kind: 'error'; status: 404 | 503 }
type PublicDataOptions = { origin: string; key: string; fetcher?: typeof fetch }
const staticArticleSlugs = new Set(ARTICLES.map(article => article.slug))
const citySlugs = new Set(CITIES.map(city => city.slug))
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const maxResponseBytes = 16_384

async function publicRows(url: URL, { key, fetcher = fetch }: PublicDataOptions): Promise<Record<string, unknown>[]> {
  const response = await fetcher(url, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(5000),
    cache: 'no-store',
  })
  if (!response.ok || !response.body) throw new Error('Public content unavailable')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ''
  try {
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxResponseBytes) throw new Error('Public content response too large')
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally {
    await reader.cancel()
  }
  const rows: unknown = JSON.parse(text)
  if (!Array.isArray(rows) || rows.length > 1 || rows.some(row => !row || typeof row !== 'object' || Array.isArray(row))) {
    throw new Error('Invalid public content response')
  }
  return rows as Record<string, unknown>[]
}

/** Only dynamic public content needs a database read; never forward a user's auth or cookies. */
export async function publicRouteDecision(pathname: string, options?: PublicDataOptions): Promise<Decision> {
  const match = /^\/(artiklar|byra|byraer)\/([^/]+)$/.exec(pathname)
  if (!match) return { kind: 'pass' }
  const [, section, encodedSlug] = match
  let slug: string
  try { slug = decodeURIComponent(encodedSlug) } catch { return { kind: 'error', status: 404 } }
  const article = section === 'artiklar'
  if (slug.length > 180 || !(article ? slugPattern.test(slug) : isPublicAgencySlug(slug))) return { kind: 'error', status: 404 }
  if (section === 'byraer' && citySlugs.has(slug)) return { kind: 'pass' }
  // These articles are published in source and also remain the browser's fallback.
  if (section === 'artiklar' && staticArticleSlugs.has(slug)) return { kind: 'pass' }
  if (section !== 'artiklar' && isExcludedPublicAgency({ slug })) return { kind: 'error', status: 404 }

  const data = options ?? publicSupabaseConfig(process.env)
  try {
    const url = new URL(article ? '/rest/v1/articles' : '/rest/v1/rpc/get_public_agencies', data.origin)
    url.searchParams.set('slug', `eq.${slug}`)
    url.searchParams.set('select', article ? 'slug,status,h1,published_date' : 'slug,company_name')
    url.searchParams.set('limit', '2')
    if (article) url.searchParams.set('status', 'eq.published')
    const [row] = await publicRows(url, data)
    if (!row) return { kind: 'error', status: 404 }
    const name = row[article ? 'h1' : 'company_name']
    if (row.slug !== slug || typeof name !== 'string' || !name.trim()) throw new Error('Invalid public record')
    if (article && (row.status !== 'published' || typeof row.published_date !== 'string'
      || !/^\d{4}-\d{2}-\d{2}$/.test(row.published_date) || !Number.isFinite(Date.parse(row.published_date)))) {
      throw new Error('Invalid published article')
    }
    const canonical = `/${article ? 'artiklar' : 'byra'}/${encodeURIComponent(slug)}`
    return section === 'byraer' ? { kind: 'redirect', pathname: canonical } : { kind: 'pass', canonical }
  } catch {
    // A timeout or rejected API request is not evidence that a page is missing.
    return { kind: 'error', status: 503 }
  }
}
