import { createServerFn } from '@tanstack/react-start'

const slug = (value: string) => (typeof value === 'string' ? value.slice(0, 200) : '')

/** The published article for a slug, read on the server so the first HTML response has its text. */
export const getPublicArticle = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(async ({ data }) => {
    const { readPublicArticle, articleSummaries } = await import('./publicPages.server')
    const result = await readPublicArticle(data)
    if (result.kind === 'unavailable') await answerUnavailable()
    if (result.kind !== 'found') return { ...result, more: [] }
    // Same subject first, so guides link to the guides a reader needs next.
    const others = articleSummaries().filter(article => article.slug !== data)
    const same = others.filter(article => article.category.toLowerCase() === result.page.category.toLowerCase())
    const more = [...same, ...others.filter(article => !same.includes(article))].slice(0, 6)
      .map(({ slug: path, h1, category }) => ({ slug: path, h1, category }))
    const { withKnownLinks } = await import('./seoCatalogue.server')
    return { ...result, page: withKnownLinks(result.page), more }
  })

export const getArticleSummaries = createServerFn({ method: 'GET' })
  .handler(async () => (await import('./publicPages.server')).articleSummaries())

/** A published agency profile, read on the server for the same reason. */
export const getPublicAgency = createServerFn({ method: 'GET' })
  .validator(slug)
  .handler(async ({ data }) => {
    const { readPublicAgency } = await import('./publicPages.server')
    const result = await readPublicAgency(data)
    if (result.kind === 'unavailable') await answerUnavailable()
    return result
  })

/** 503 tells search engines to come back; a 404 or an empty 200 would drop the page. */
async function answerUnavailable() {
  const { setResponseHeader, setResponseStatus } = await import('@tanstack/react-start/server')
  setResponseStatus(503)
  setResponseHeader('Retry-After', '60')
}
