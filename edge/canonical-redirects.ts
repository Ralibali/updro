import { canonicalPagePath } from '../src/lib/seoRedirects'

/** HTTP handler for the updro.se/* CDN route. Other traffic stays on the existing origin. */
export default {
  fetch(request: Request): Promise<Response> | Response {
    const url = new URL(request.url)
    if (url.hostname === 'updro.se' && ['GET', 'HEAD'].includes(request.method)) {
      const path = canonicalPagePath(url.pathname)
      if (url.protocol === 'http:' || path) {
        url.protocol = 'https:'
        if (path) url.pathname = path
        return Response.redirect(url.href, 301)
      }
    }
    return fetch(request)
  },
}
