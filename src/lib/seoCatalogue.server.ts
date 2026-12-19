import { builtProfiles } from './localAgencies'
import type { ArticlePage } from './seoArticles'
import { privateEntries } from './privateSeo'
import {
  generateSectionSitemapXml,
  generateSitemapIndexXml,
  generateSitemapXml,
  getAllStaticSeoRoutes,
  staticHeadData,
  type SitemapSection,
  type StaticHeadData,
  type StaticSeoRoute,
} from './seoStatic'

declare const __UPDRO_BUILD_ARTICLES__: ArticlePage[]

let routes: StaticSeoRoute[] | undefined
let byPath: Map<string, StaticSeoRoute> | undefined

/** Every public page known at build time, plus the account entry pages (noindex). */
const allRoutes = () => {
  routes ??= [
    ...getAllStaticSeoRoutes(builtProfiles, typeof __UPDRO_BUILD_ARTICLES__ === 'undefined' ? [] : __UPDRO_BUILD_ARTICLES__),
    ...privateEntries.map(page => ({ ...page, priority: 0.1, changefreq: 'yearly' as const, noindex: true })),
  ]
  return routes
}

const indexable = () => allRoutes().filter(route => !route.noindex)

export const lookupSeoHead = (pathname: string): StaticHeadData | null => {
  byPath ??= new Map(allRoutes().map(route => [route.path, route]))
  const path = pathname.replace(/\/+$/, '') || '/'
  const route = byPath.get(path)
  return route ? staticHeadData(route) : null
}

const xml = (body: string | null) => body === null
  ? new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  : new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })

export const sitemapResponse = () => xml(generateSitemapXml(indexable()))
export const sitemapIndexResponse = () => xml(generateSitemapIndexXml(indexable()))
export const sectionSitemapResponse = (section: SitemapSection) => xml(generateSectionSitemapXml(section, indexable()))
