import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/sitemap-index.xml')({
  server: {
    handlers: {
      GET: async () => {
        const catalogue = await import('@/lib/seoCatalogue.server')
        return catalogue.sitemapIndexResponse()
      },
    },
  },
})
