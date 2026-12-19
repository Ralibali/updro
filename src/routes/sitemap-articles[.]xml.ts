import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/sitemap-articles.xml')({
  server: {
    handlers: {
      GET: async () => {
        const catalogue = await import('@/lib/seoCatalogue.server')
        return catalogue.sectionSitemapResponse('articles')
      },
    },
  },
})
