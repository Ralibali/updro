import { builtProfiles } from './localAgencies'
import type { ArticlePage } from './seoArticles'
import { privateEntries } from './privateSeo'
import { readPublicAgency, readPublicArticle } from './publicPages.server'
import { canonicalInternalHref } from './seoRedirects'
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

const findRoute = (pathname: string) => {
  byPath ??= new Map(allRoutes().map(route => [route.path, route]))
  return byPath.get(pathname.replace(/\/+$/, '') || '/')
}

export const lookupSeoHead = (pathname: string): StaticHeadData | null => {
  const route = findRoute(pathname)
  return route ? staticHeadData(route) : null
}

/** False for a path on Updro that has no page. Articles written by a model link to pages that never existed. */
export const isKnownLink = (href: string): boolean =>
  !href.startsWith('/') || findRoute(canonicalInternalHref(href).split(/[?#]/, 1)[0] ?? '') !== undefined

/** The article without links to pages that do not exist. The words of such a link stay. */
export function withKnownLinks(article: ArticlePage): ArticlePage {
  const clean = (text: string) => text.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (link, label: string, href: string) => isKnownLink(href) ? link : label)
  return {
    ...article,
    intro: clean(article.intro),
    sections: article.sections.map(section => ({ ...section, content: clean(section.content) })),
    faq: article.faq.map(item => ({ ...item, a: clean(item.a) })),
    relatedLinks: article.relatedLinks.filter(link => isKnownLink(link.href)),
  }
}

/** Head for an article or agency profile published after the latest build. */
export async function lookupPublishedSeoHead(pathname: string): Promise<StaticHeadData | null | undefined> {
  const path = pathname.replace(/\/+$/, '')
  const [, section, slug] = /^\/(artiklar|byra)\/([^/]+)$/.exec(path) ?? []
  if (!section || !slug) return null
  let published: StaticSeoRoute[]
  if (section === 'artiklar') {
    const article = await readPublicArticle(slug)
    if (article.kind !== 'found') return article.kind === 'missing' ? null : undefined
    published = getAllStaticSeoRoutes([], [article.page])
  } else {
    const agency = await readPublicAgency(slug)
    if (agency.kind !== 'found') return agency.kind === 'missing' ? null : undefined
    published = getAllStaticSeoRoutes([{ ...agency.page, city: agency.page.city ?? '' }])
  }
  const route = published.find(candidate => candidate.path === path)
  return route ? staticHeadData(route) : null
}

const xml = (body: string | null) => body === null
  ? new Response('Not found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  : new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })

export const sitemapResponse = () => xml(generateSitemapXml(indexable()))
export const sitemapIndexResponse = () => xml(generateSitemapIndexXml(indexable()))
export const sectionSitemapResponse = (section: SitemapSection) => xml(generateSectionSitemapXml(section, indexable()))
