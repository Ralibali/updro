import { readFileSync, statSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { canonicalPagePath } from '../src/lib/seoRedirects'
import { isPrivateRoute } from '../src/lib/privateSeo'
import { publicRouteDecision } from '../server/publicRouting'
import { publicStatusResponse } from '../server/httpStatus'
import { runtimeDocument } from './runtimeRoutes'

const redirect: Connect.NextHandleFunction = (req, res, next) => {
  if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
  const [pathname] = req.url.split('?')
  const target = canonicalPagePath(pathname)
  if (!target) return next()
  res.writeHead(301, { Location: target + req.url.slice(pathname.length) })
  res.end()
}

export function canonicalRouting(publicData?: { origin: string; key: string; fetcher?: typeof fetch }): Plugin {
  return {
    name: 'updro-canonical-http-routing',
    configureServer(server) { server.middlewares.use(redirect) },
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(redirect)
      server.middlewares.use(async (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()
        const url = req.url || '/'
        const pathname = url.split('?', 1)[0]
        const decision = await publicRouteDecision(pathname, publicData)
        if (decision.kind === 'error') {
          const response = publicStatusResponse(decision.status, req.method)
          res.writeHead(response.status, Object.fromEntries(response.headers))
          res.end(await response.text())
          return
        }
        if (decision.kind === 'redirect') {
          res.writeHead(301, { Location: decision.pathname + url.slice(pathname.length) })
          res.end()
          return
        }
        if (decision.canonical) res.setHeader('Link', `<https://updro.se${decision.canonical}>; rel="canonical"`)
        const isFile = (document: string) => {
          const file = resolve(dist, '.' + document)
          if (!file.startsWith(dist + sep)) return false
          try { return statSync(file).isFile() } catch { return false }
        }
        // decodeURI handles UTF-8 filenames without turning encoded path separators into slashes.
        let filePath = pathname
        try { filePath = decodeURI(pathname) } catch { /* malformed escapes remain a filesystem miss */ }
        const document = [filePath, filePath.replace(/\/$/, '') + '/index.html', runtimeDocument(pathname)]
          .find((candidate): candidate is string => !!candidate && isFile(candidate))
        if (document) {
          req.url = document + url.slice(pathname.length)
          if (isPrivateRoute(pathname) || pathname === '/app.html') res.setHeader('X-Robots-Tag', 'noindex')
          return next()
        }
        // Vite's normal SPA fallback would turn this into a misleading 200.
        // Match Vercel's filesystem miss and custom 404 behavior in preview.
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': 'noindex' })
        res.end(req.method === 'HEAD' ? undefined : readFileSync(resolve(dist, '404.html')))
      })
    },
  }
}
