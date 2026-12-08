/**
 * Single source of truth for legacy URL aliases/redirects on updro.se.
 *
 * Consumed by:
 * - `src/App.tsx` – client-side `<Navigate replace>` routes, including prefixes.
 * - `build/prerender.ts` – static redirects for the exact legacy paths.
 * - `vercel.ts` – HTTP redirects for Vercel deployments.
 * - `public/_redirects` – static hosting rules. NOTE: verified 2026-08-29
 *   that the current host does NOT execute `_redirects`; the file is kept in
 *   sync with this module as documentation/config for a future host that
 *   supports it (Netlify/Cloudflare Pages/edge worker).
 * - `src/lib/seoRedirects.test.ts` – regression tests asserting the map and
 *   `_redirects` stay aligned.
 *
 * Do NOT add valid SPA routes here – only legacy URLs that must move.
 */

export interface LegacyRedirect {
  /** Exact legacy path (no trailing slash, no params). */
  from: string
  /** Canonical target path. */
  to: string
  /** Why this alias exists (historical name/campaign). */
  reason: string
}

/** Exact-path legacy aliases. Order matters only for readability. */
export const LEGACY_REDIRECTS: readonly LegacyRedirect[] = [
  { from: '/ux-webbdesign', to: '/webbdesign', reason: 'tidigare namn för webbdesign' },
  // Duplicate landing page: rendered the same component as /for-byraer.
  { from: '/landing/byra', to: '/for-byraer', reason: 'dubblett av /for-byraer (samma komponent)' },

  // Old content-namespace names.
  { from: '/guider', to: '/artiklar', reason: 'gammalt namn på artikelindex' },
  { from: '/kunskapsbank', to: '/artiklar', reason: 'gammalt namn på artikelindex' },

  // Partna/Swivrr comparison aliases.
  { from: '/updro-vs-partna', to: '/partna-alternativ', reason: 'gammal jämförelse-URL' },
  { from: '/jamfor-partna', to: '/partna-alternativ', reason: 'gammal jämförelse-URL' },
  { from: '/alternativ-till-partna', to: '/partna-alternativ', reason: 'gammal jämförelse-URL' },
  { from: '/updro-vs-swivrr', to: '/swivrr-alternativ', reason: 'gammal jämförelse-URL' },

  // Standalone calculator URLs that moved under /verktyg/.
  { from: '/hemsida-pris-kalkylator', to: '/verktyg/hemsida-pris-kalkylator', reason: 'kalkylator flyttad under /verktyg' },
  { from: '/vad-kostar-en-hemsida-kalkylator', to: '/verktyg/hemsida-pris-kalkylator', reason: 'kalkylator flyttad under /verktyg' },

  { from: '/webbdesign/goteborg', to: '/byraer/goteborg/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/webbutveckling/goteborg', to: '/byraer/goteborg/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/webbutveckling/stockholm', to: '/byraer/stockholm/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/ehandel/stockholm', to: '/byraer/stockholm/ehandel', reason: 'samlad sida för samma sökintention' },
  { from: '/ehandel/goteborg', to: '/byraer/goteborg/ehandel', reason: 'samlad sida för samma sökintention' },
  { from: '/grafisk-design/stockholm', to: '/byraer/stockholm/grafisk-design', reason: 'samlad sida för samma sökintention' },
  { from: '/hitta-seo-byra', to: '/basta-seo-byran', reason: 'samlad sida för samma sökintention' },
  { from: '/stader/umea', to: '/byraer/umea', reason: 'samlad sida för samma sökintention' },
  { from: '/artiklar/vad-kostar-digital-marknadsforing', to: '/digital-marknadsforing/pris', reason: 'samlad sida för samma sökintention' },

  { from: '/webbdesign/stockholm', to: '/byraer/stockholm/webbutveckling', reason: 'alternativ adress för samma lokala tjänst' },
  { from: '/google-ads/vasteras', to: '/byraer/vasteras/google-ads', reason: 'alternativ adress för samma lokala tjänst' },
  { from: '/seo/norrkoping', to: '/byraer/norrkoping/seo', reason: 'alternativ adress för samma lokala tjänst' },
  { from: '/digital-marknadsforing/orebro', to: '/byraer/orebro/digital-marknadsforing', reason: 'alternativ adress för samma lokala tjänst' },

  // Old local-SEO URLs -> existing city/service pages.
  { from: '/webbyra-stockholm', to: '/byraer/stockholm/webbutveckling', reason: 'gammal lokal SEO-URL' },
  { from: '/webbyra-goteborg', to: '/byraer/goteborg/webbutveckling', reason: 'gammal lokal SEO-URL' },
  { from: '/webbyra-malmo', to: '/byraer/malmo', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-stockholm', to: '/seo/stockholm', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-goteborg', to: '/seo/goteborg', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-malmo', to: '/seo/malmo', reason: 'gammal lokal SEO-URL' },

  // Removed pages that were once in the sitemap (found in git history 2026-12).
  { from: '/basta-app-byran', to: '/basta-apputvecklare', reason: 'borttagen sida, samma sökintention' },
  { from: '/ux-ui-design', to: '/byraer/kategori/ux-ui-design', reason: 'borttagen kategorisida' },
  { from: '/artiklar/seo-guide-nyborjare', to: '/artiklar/seo-guide-foretag', reason: 'borttagen artikel, samma ämne' },
  { from: '/kunskapsbank/kostnad-ny-hemsida', to: '/artiklar/vad-kostar-en-hemsida-2026', reason: 'borttagen artikel, samma ämne' },
  { from: '/kunskapsbank/skapa-hemsida-med-egen-doman', to: '/artiklar/skapa-hemsida-foretag-guide', reason: 'borttagen artikel, samma ämne' },
  { from: '/kunskapsbank/hitta-grafisk-designer', to: '/basta-designbyran', reason: 'borttagen artikel, samma sökintention' },
  { from: '/kunskapsbank/konsult-marknadsforing', to: '/basta-marknadsforingsbyra', reason: 'borttagen artikel, samma sökintention' },
  ...legacyCityServiceRedirects(),
]

/**
 * Old `/<service>/<city>` pages for services that no longer have their own
 * city pages. Each maps to the national page for the same service. City pages
 * under /byraer are not used as targets: they turn noindex when a city has
 * fewer than three agencies, and a redirect must land on an indexable page.
 * Services with no close match (affarsutveckling, video-foto) are left as 404.
 */
function legacyCityServiceRedirects(): LegacyRedirect[] {
  const cities = ['goteborg', 'helsingborg', 'jonkoping', 'linkoping', 'lund', 'malmo', 'norrkoping', 'orebro', 'umea', 'uppsala', 'vasteras']
  const services: Record<string, () => string> = {
    'webbdesign': () => '/basta-webbyran',
    'app-utveckling': () => '/basta-apputvecklare',
    'varumarke-pr': () => '/basta-designbyran',
    'sociala-medier': () => '/basta-sociala-medier-byran',
    'ai-utveckling': () => '/basta-ai-byran',
    'it-konsult': () => '/basta-it-konsulten',
    'mjukvaruutveckling': () => '/basta-it-konsulten',
  }
  // Already redirected above, or still a live page.
  const handled = new Set([
    '/webbdesign/goteborg', '/webbdesign/stockholm', '/webbdesign/malmo',
    '/app-utveckling/goteborg', '/app-utveckling/malmo',
    '/it-konsult/goteborg', '/it-konsult/malmo', '/mjukvaruutveckling/goteborg',
  ])
  const out: LegacyRedirect[] = []
  for (const [service, target] of Object.entries(services)) {
    for (const city of cities) {
      const from = `/${service}/${city}`
      if (!handled.has(from)) out.push({ from, to: target(), reason: 'borttagen stadssida för tjänst' })
    }
  }
  for (const city of ['goteborg', 'malmo', 'stockholm']) {
    out.push({ from: `/byraer/${city}/webb`, to: `/byraer/${city}`, reason: 'gammal kort kategoriadress' })
  }
  return out
}

/**
 * Single-segment prefix aliases: `<from>/<slug>` -> `<to>/<slug>`.
 * Only one path segment is carried over; deeper paths are left untouched.
 * NOTE: `/stader` itself is a valid page (CitiesIndex) and must NOT redirect.
 */
export const LEGACY_PREFIX_REDIRECTS = [
  { from: '/guider', to: '/artiklar' },
  { from: '/kunskapsbank', to: '/artiklar' },
  { from: '/stader', to: '/byraer' },
] as const

const normalize = (pathname: string) =>
  pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname

/**
 * Resolve a pathname to its canonical redirect target, or null when the path
 * is not a known legacy alias (i.e. it should be routed normally / 404).
 */
export const resolveLegacyRedirect = (pathname: string): string | null => {
  const path = normalize(pathname.split(/[?#]/)[0] ?? '')

  const exact = LEGACY_REDIRECTS.find(redirect => redirect.from === path)
  if (exact) return exact.to

  for (const prefix of LEGACY_PREFIX_REDIRECTS) {
    if (path.startsWith(`${prefix.from}/`)) {
      const rest = path.slice(prefix.from.length + 1)
      if (!rest || rest.includes('/')) return null
      const target = `${prefix.to}/${rest}`
      return LEGACY_REDIRECTS.find(redirect => redirect.from === target)?.to ?? target
    }
  }

  return null
}

export function canonicalInternalHref(href: string): string {
  const path = href.split(/[?#]/, 1)[0] ?? ''
  const target = canonicalPagePath(path)
  return target ? target + href.slice(path.length) : href
}

/** Canonical public page paths. Keep application parameters and fragments with the caller. */
export function canonicalPagePath(path: string): string | null {
  if (!path.startsWith('/') || /[\\\r\n]/.test(path) || path.startsWith('//')) return null
  const target = resolveLegacyRedirect(path)
  if (target) return target
  const clean = normalize(path)
  return clean && clean !== path ? clean : null
}

/** Static fallback; query parameters and fragments survive in JS-capable clients. */
export const renderLegacyRedirectHtml = (to: string): string => {
  if (!/^\/[a-z0-9]+(?:[/-][a-z0-9]+)*$/.test(to)) {
    throw new Error(`Ogiltig målsökväg för legacy-redirect: ${to}`)
  }
  const target = `https://updro.se${to}`
  return `<!doctype html>
<html lang="sv">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/png" sizes="512x512" href="/favicon.png" />
    <link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg" />
    <title>Sidan har flyttat | Updro</title>
    <link rel="canonical" href="${target}" />
    <meta http-equiv="refresh" content="0; url=${to}" />
    <script>location.replace(${JSON.stringify(to)} + location.search + location.hash)</script>
  </head>
  <body>
    <p>Sidan har flyttat till <a href="${to}">${target}</a>.</p>
  </body>
</html>
`
}
