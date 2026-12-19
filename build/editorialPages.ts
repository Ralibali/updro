import type { Plugin } from 'vite'
import { DEEP_ENRICHMENT } from '../src/lib/seoDeepEnrichment'
import { getIndexableSeoRoutes } from '../src/lib/seoStatic'

const loadersId = 'virtual:updro-editorial-loaders'
const sitemapId = 'virtual:updro-sitemap-paths'
const blockPrefix = 'virtual:updro-editorial:'

/** Keep the full editorial catalogue in the build process. Each browser import gets one article's content. */
export function editorialPages(paths = getIndexableSeoRoutes().map(route => route.path)): Plugin {
  return {
    name: 'updro-editorial-pages',
    resolveId(id) {
      if (id === loadersId || id === sitemapId || id.startsWith(blockPrefix)) return '\0' + id
      return undefined
    },
    load(id) {
      if (id === '\0' + sitemapId) {
        return 'export default ' + JSON.stringify(paths)
      }
      if (id === '\0' + loadersId) {
        const entries = Object.keys(DEEP_ENRICHMENT).map(path =>
          JSON.stringify(path) + ': () => import(' + JSON.stringify(blockPrefix + path) + ')'
        )
        return 'export default {' + entries.join(',\n') + '}'
      }
      if (id.startsWith('\0' + blockPrefix)) {
        const path = id.slice(blockPrefix.length + 1)
        const block = DEEP_ENRICHMENT[path]
        if (!block) this.error('Missing editorial content for ' + path)
        return 'export default ' + JSON.stringify(block)
      }
      return undefined
    },
    generateBundle(_options, bundle) {
      // The server may hold the full catalogue (sitemaps, page metadata). Browsers must not.
      if (this.environment && this.environment.name !== 'client') return
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue
        const catalogue = chunk.moduleIds.find(id => /\/src\/lib\/(seoDeepEnrichment|seoStatic)\.ts$/.test(id))
        if (catalogue) this.error('The full SEO catalogue was included in a browser chunk: ' + chunk.fileName)
      }
    },
  }
}
