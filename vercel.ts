import { LEGACY_PREFIX_REDIRECTS, LEGACY_REDIRECTS } from './src/lib/seoRedirects'

const redirect = (source: string, destination: string) => ({
  source: source + '{/}*',
  destination,
  statusCode: 301,
})

// Some articles also moved out of their original content section. Resolve both
// old names in one response before applying the general section redirect.
const movedChildren = LEGACY_PREFIX_REDIRECTS.flatMap(prefix =>
  LEGACY_REDIRECTS
    .filter(({ from }) => from.startsWith(prefix.to + '/') && !from.slice(prefix.to.length + 1).includes('/'))
    .map(({ from, to }) => redirect(prefix.from + from.slice(prefix.to.length), to)),
)

export const config = {
  redirects: [
    ...LEGACY_REDIRECTS.map(({ from, to }) => redirect(from, to)),
    ...movedChildren,
    ...LEGACY_PREFIX_REDIRECTS.map(({ from, to }) => redirect(from + '/:slug', to + '/:slug')),
    { source: '/:page+{/}+', destination: '/:page', statusCode: 301 },
  ],
}
