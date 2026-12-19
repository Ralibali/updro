import { describe, expect, it } from 'vitest'
import loaders from 'virtual:updro-editorial-loaders'
import paths from 'virtual:updro-sitemap-paths'
import { DEEP_ENRICHMENT } from './seoDeepEnrichment'
import { getIndexableSeoRoutes, renderStaticHtml } from './seoStatic'
import { privateEntries } from './privateSeo'

describe('delivered SEO documents', () => {
  it('serves independent content for a price guide and a different category', async () => {
    expect(Object.keys(loaders).sort()).toEqual(Object.keys(DEEP_ENRICHMENT).sort())
    for (const path of ['/seo/pris', '/webbutveckling/stockholm']) {
      expect((await loaders[path]!()).default).toEqual(DEEP_ENRICHMENT[path])
    }
    expect(loaders['/logga-in']).toBeUndefined()
  })
  it('builds private entry documents with a self canonical and keeps them out of the public sitemap', () => {
    expect(paths).toEqual(getIndexableSeoRoutes().map(route => route.path))
    const template = '<html><head></head><body><div id="root"></div></body></html>'
    for (const page of privateEntries) {
      expect(paths).not.toContain(page.path)
      const html = renderStaticHtml(template, { ...page, noindex: true, priority: 0.1, changefreq: 'yearly' })
      const doc = new DOMParser().parseFromString(html, 'text/html')
      expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://updro.se' + page.path)
      expect(doc.querySelector('meta[name=robots]')?.getAttribute('content')).toBe('noindex, nofollow')
      expect(doc.querySelector('h1')?.textContent).toBe(page.h1)
    }
  })
})
