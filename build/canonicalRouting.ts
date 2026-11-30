import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { canonicalPagePath } from '../src/lib/seoRedirects'

const redirect: Connect.NextHandleFunction = (req, res, next) => {
  if (!req.url || (req.method !== 'GET' && req.method !== 'HEAD')) return next()
  const [pathname] = req.url.split('?')
  const target = canonicalPagePath(pathname)
  if (!target) return next()
  res.writeHead(301, { Location: target + req.url.slice(pathname.length) })
  res.end()
}

export function canonicalRouting(): Plugin {
  return {
    name: 'updro-canonical-http-routing',
    configureServer(server) { server.middlewares.use(redirect) },
    configurePreviewServer(server) {
      const dist = resolve(server.config.root, server.config.build.outDir)
      server.middlewares.use(redirect)
      server.middlewares.use((req, _res, next) => {
        const url = req.url || '/'
        const path = url.split('?', 1)[0]
        if ((req.method === 'GET' || req.method === 'HEAD') && /^\/[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(path)) {
          const document = path + '/index.html'
          if (existsSync(resolve(dist, document.slice(1)))) req.url = document + url.slice(path.length)
        }
        next()
      })
    },
  }
}
