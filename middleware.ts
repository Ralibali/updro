import { next } from '@vercel/functions'
import { publicRouteDecision } from './server/publicRouting'
import { publicStatusResponse } from './server/httpStatus'

export const config = {
  runtime: 'nodejs',
  matcher: ['/artiklar/:slug', '/byra/:slug', '/byraer/:slug'],
}

export default async function middleware(request: Request): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return publicStatusResponse(405, request.method)
  const url = new URL(request.url)
  const decision = await publicRouteDecision(url.pathname)
  if (decision.kind === 'error') return publicStatusResponse(decision.status, request.method)
  if (decision.kind === 'redirect') {
    url.pathname = decision.pathname
    return Response.redirect(url, 301)
  }
  // New CMS pages may not yet have prerendered HTML. Give crawlers the correct
  // canonical immediately; the client then adds the same canonical to <head>.
  return next(decision.canonical ? { headers: { Link: `<https://updro.se${decision.canonical}>; rel="canonical"` } } : undefined)
}
