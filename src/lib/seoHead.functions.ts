import { createServerFn } from '@tanstack/react-start'

/** Title, description, canonical and schema for a public path, read from the server-side catalogue. */
export const getSeoHead = createServerFn({ method: 'GET' })
  .validator((path: string) => (typeof path === 'string' ? path.slice(0, 300) : '/'))
  .handler(async ({ data }) => {
    try {
      const { lookupSeoHead } = await import('./seoCatalogue.server')
      return lookupSeoHead(data)
    } catch (error) {
      console.error('SEO head lookup failed', error)
      return null
    }
  })
