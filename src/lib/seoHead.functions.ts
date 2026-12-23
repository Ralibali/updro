import { createServerFn } from '@tanstack/react-start'

/**
 * Title, description, canonical and schema for a public path, read from the server-side catalogue.
 * null: the address is not a public page. undefined: the lookup failed and says nothing about the page.
 */
export const getSeoHead = createServerFn({ method: 'GET' })
  .validator((path: string) => (typeof path === 'string' ? path.slice(0, 300) : '/'))
  .handler(async ({ data }) => {
    try {
      const { lookupPublishedSeoHead, lookupSeoHead } = await import('./seoCatalogue.server')
      return lookupSeoHead(data) ?? await lookupPublishedSeoHead(data)
    } catch (error) {
      console.error('SEO head lookup failed', error)
      return undefined
    }
  })
