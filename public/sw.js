/* Only public documents and successful same-origin static assets are cached.
 * Account pages, project forms, portal tokens and query strings stay online-only.
 * Cache failures must never turn a successful network response into an error. */

const VERSION = 'updro-v3'
const STATIC_CACHE = `${VERSION}-static`
const PAGE_CACHE = `${VERSION}-pages`
const OFFLINE_PAGE = '/offline.html'
const PRECACHE = [OFFLINE_PAGE, '/manifest.webmanifest', '/favicon.png', '/favicon.svg']
const PRIVATE_PATH = /^\/(?:admin|dashboard|kundportal|publicera|logga-in|registrera|bekrafta-epost|aterstall-losenord)(?:\/|$)/i
const STATIC_LIMIT = 80
const PAGE_LIMIT = 30

async function storeResponse(cacheName, request, response, limit) {
  if (!response.ok || response.redirected) return
  try {
    const cache = await caches.open(cacheName)
    await cache.put(request, response)
    const keys = await cache.keys()
    // Keep offline assets even when older hashed chunks are evicted.
    const removable = keys.filter(key => !PRECACHE.includes(new URL(key.url, self.location.origin).pathname))
    const overflow = Math.max(0, keys.length - limit)
    await Promise.all(removable.slice(0, overflow).map(key => cache.delete(key)))
  } catch {
    // Storage can be full or unavailable, especially in private browsing.
  }
}

async function offlineResponse() {
  const cached = await caches.match(OFFLINE_PAGE).catch(() => undefined)
  if (cached) return new Response(cached.body, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })
  return new Response('Du är offline. Kontrollera anslutningen och ladda om sidan.', {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches
      .keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('updro-') && !k.startsWith(VERSION + '-')).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return
  // Match the router's decoded, case-insensitive paths. Malformed paths are
  // online-only rather than accidentally becoming cacheable public documents.
  let pathname = null
  try { pathname = decodeURIComponent(url.pathname) } catch { /* online-only */ }
  const cacheablePath = pathname !== null && !url.search && !PRIVATE_PATH.test(pathname)

  if (request.mode === 'navigate') {
    const publicPage = cacheablePath
    event.respondWith(
      fetch(request)
        .then(response => {
          if (publicPage && response.ok && response.headers.get('Content-Type')?.includes('text/html')) {
            event.waitUntil(storeResponse(PAGE_CACHE, request, response.clone(), PAGE_LIMIT))
          }
          return response
        })
        .catch(async () => {
          if (publicPage) {
            const cached = await caches.match(request).catch(() => undefined)
            if (cached) return cached
          }
          return offlineResponse()
        }),
    )
    return
  }

  if (cacheablePath && /\.(js|css|png|jpg|jpeg|svg|webp|avif|ico|woff2?|webmanifest)$/.test(url.pathname)) {
    event.respondWith(
      caches.match(request).catch(() => undefined).then(cached => {
        // Vite fingerprints /assets/ filenames; an existing file cannot change.
        if (cached && url.pathname.startsWith('/assets/')) return cached
        const fetched = fetch(request).then(response => {
          event.waitUntil(storeResponse(STATIC_CACHE, request, response.clone(), STATIC_LIMIT))
          return response
        })
        if (cached) {
          // A failed refresh while offline must not reject an unobserved promise.
          event.waitUntil(fetched.then(() => undefined).catch(() => undefined))
          return cached
        }
        return fetched.catch(() => Response.error())
      }),
    )
  }
})

/* Web push: visa notisen även när sajten är stängd. */
self.addEventListener('push', event => {
  if (!event.data) return
  let data = {}
  try {
    data = event.data.json()
  } catch {
    data = { title: 'Updro', body: event.data.text() }
  }
  event.waitUntil(
    self.registration.showNotification(data.title || 'Updro', {
      body: data.body || '',
      icon: data.icon || '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: { link: data.link || '/' },
    }),
  )
})

self.addEventListener('notificationclick', event => {
  event.notification.close()
  // Öppna bara sidor på updro.se, även om en notis skulle bära en extern länk.
  let link = '/'
  try {
    const target = new URL(event.notification.data?.link || '/', self.location.origin)
    if (target.origin === self.location.origin) link = target.pathname + target.search + target.hash
  } catch {
    link = '/'
  }
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windowClients => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(link)
          return client.focus()
        }
      }
      return clients.openWindow(link)
    }),
  )
})
