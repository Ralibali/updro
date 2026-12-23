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
  { from: '/webbyra-malmo', to: '/byraer/malmo/webbutveckling', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-stockholm', to: '/byraer/stockholm/seo', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-goteborg', to: '/byraer/goteborg/seo', reason: 'gammal lokal SEO-URL' },
  { from: '/seo-byra-malmo', to: '/byraer/malmo/seo', reason: 'gammal lokal SEO-URL' },

  // One page per local search. These had no agencies and competed with the page that lists them.
  { from: '/webbutveckling/malmo', to: '/byraer/malmo/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/webbdesign/malmo', to: '/byraer/malmo/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/ehandel/malmo', to: '/byraer/malmo/ehandel', reason: 'samlad sida för samma sökintention' },
  { from: '/digital-marknadsforing/malmo', to: '/byraer/malmo/digital-marknadsforing', reason: 'samlad sida för samma sökintention' },
  { from: '/seo/malmo', to: '/byraer/malmo/seo', reason: 'samlad sida för samma sökintention' },
  { from: '/basta-webbyran-malmo', to: '/byraer/malmo/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/webbutveckling/uppsala', to: '/byraer/uppsala/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/digital-marknadsforing/stockholm', to: '/byraer/stockholm/digital-marknadsforing', reason: 'samlad sida för samma sökintention' },
  { from: '/google-ads/stockholm', to: '/byraer/stockholm/google-ads', reason: 'samlad sida för samma sökintention' },
  { from: '/seo/stockholm', to: '/byraer/stockholm/seo', reason: 'samlad sida för samma sökintention' },
  { from: '/basta-webbyran-stockholm', to: '/byraer/stockholm/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/digital-marknadsforing/goteborg', to: '/byraer/goteborg/digital-marknadsforing', reason: 'samlad sida för samma sökintention' },
  { from: '/google-ads/goteborg', to: '/byraer/goteborg/google-ads', reason: 'samlad sida för samma sökintention' },
  { from: '/seo/goteborg', to: '/byraer/goteborg/seo', reason: 'samlad sida för samma sökintention' },
  { from: '/basta-webbyran-goteborg', to: '/byraer/goteborg/webbutveckling', reason: 'samlad sida för samma sökintention' },

  // Articles about agencies in one city. The local page names agencies whose office we have checked.
  { from: '/artiklar/webbyra-uppsala-wordpress', to: '/byraer/uppsala/webbutveckling', reason: 'artikel med gissade priser, ersatt av kontrollerad lista' },
  { from: '/artiklar/basta-webbyra-linkoping', to: '/byraer/linkoping/webbutveckling', reason: 'samlad sida för samma sökintention' },
  { from: '/artiklar/seo-byra-jonkoping', to: '/byraer/jonkoping/seo', reason: 'samlad sida för samma sökintention' },
  { from: '/artiklar/case-study-ehandel-seo-malmo-200-procent', to: '/basta-ehandel-byran', reason: 'påhittat kundcase' },
  // Never an article, but Google shows the address for "bästa webbyrå".
  { from: '/artiklar/seo-for-ehandel', to: '/basta-webbyran', reason: 'död adress som visas i Google' },

  // One page per "which agency" question. These were short and named no agencies.
  { from: '/webbutveckling/byra', to: '/basta-webbyran', reason: 'samlad sida för samma sökintention' },
  { from: '/ehandel/byra', to: '/basta-ehandel-byran', reason: 'samlad sida för samma sökintention' },
  { from: '/seo/byra', to: '/basta-seo-byran', reason: 'samlad sida för samma sökintention' },
  { from: '/digital-marknadsforing/byra', to: '/basta-marknadsforingsbyra', reason: 'samlad sida för samma sökintention' },
  { from: '/digital-marknadsforing/google-ads', to: '/basta-google-ads-byran', reason: 'samlad sida för samma sökintention' },
  { from: '/sociala-medier/byra', to: '/basta-sociala-medier-byran', reason: 'samlad sida för samma sökintention' },
  { from: '/grafisk-design/ux', to: '/basta-ux-byran', reason: 'samlad sida för samma sökintention' },

  // One page per price question. The guides under /priser hold the table and the sources.
  { from: '/artiklar/webbyra-pris-2026', to: '/priser/hemsida', reason: 'samma fråga som prisguiden' },
  { from: '/artiklar/seo-pris-guide', to: '/seo/pris', reason: 'samma fråga som sidan med kalkylen' },
  { from: '/webbutveckling/pris', to: '/priser/hemsida', reason: 'samma fråga som prisguiden' },
  { from: '/webbdesign/pris', to: '/priser/hemsida', reason: 'samma fråga som prisguiden' },
  { from: '/ehandel/pris', to: '/priser/e-handel', reason: 'samma fråga som prisguiden' },
  { from: '/google-ads/pris', to: '/priser/google-ads', reason: 'samma fråga som prisguiden' },
  { from: '/artiklar/vad-kostar-google-ads', to: '/priser/google-ads', reason: 'samma fråga som prisguiden' },
  { from: '/grafisk-design/pris', to: '/priser/design', reason: 'samma fråga som prisguiden' },
  { from: '/app-utveckling/pris', to: '/priser/apputveckling', reason: 'samma fråga som prisguiden' },
  { from: '/mjukvaruutveckling/pris', to: '/priser/mjukvaruutveckling', reason: 'samma fråga som prisguiden' },
  { from: '/ai-utveckling/pris', to: '/priser/ai-utveckling', reason: 'samma fråga som prisguiden' },
  { from: '/it-konsult/pris', to: '/priser/it-konsult', reason: 'samma fråga som prisguiden' },
  { from: '/it-support/pris', to: '/priser/it-support', reason: 'samma fråga som prisguiden' },
  { from: '/sociala-medier/pris', to: '/priser/sociala-medier', reason: 'samma fråga som prisguiden' },
  { from: '/video-foto/pris', to: '/priser/video-foto', reason: 'samma fråga som prisguiden' },
  { from: '/varumarke-pr/pris', to: '/priser/varumarke-pr', reason: 'samma fråga som prisguiden' },
  { from: '/affarsutveckling/pris', to: '/priser/affarsutveckling', reason: 'samma fråga som prisguiden' },
  // The calculator for an SEO quote lives on /seo/pris, so that page answers the price question.
  { from: '/priser/seo', to: '/seo/pris', reason: 'samma fråga som sidan med kalkylen' },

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
 * city pages. Web design maps to the local page that lists web agencies. The
 * other services map to the national page. A redirect must land on an indexable
 * page, and seoRedirects.test.ts fails if a local page drops below three agencies.
 * Services with no close match (affarsutveckling, video-foto, varumarke-pr,
 * mjukvaruutveckling, it-support) are left as 404.
 */
function legacyCityServiceRedirects(): LegacyRedirect[] {
  const cities = ['goteborg', 'helsingborg', 'jonkoping', 'linkoping', 'lund', 'malmo', 'norrkoping', 'orebro', 'umea', 'uppsala', 'vasteras']
  const services: Record<string, (city: string) => string> = {
    'webbdesign': city => '/byraer/' + city + '/webbutveckling',
    'app-utveckling': () => '/basta-apputvecklare',
    'sociala-medier': () => '/basta-sociala-medier-byran',
    'ai-utveckling': () => '/basta-ai-byran',
    'it-konsult': () => '/basta-it-konsulten',
  }
  // Already redirected above, or still a live page.
  const handled = new Set([
    '/webbdesign/goteborg', '/webbdesign/stockholm', '/webbdesign/malmo',
    '/app-utveckling/goteborg', '/app-utveckling/malmo',
    '/it-konsult/goteborg', '/it-konsult/malmo',
  ])
  const out: LegacyRedirect[] = []
  for (const [service, target] of Object.entries(services)) {
    for (const city of cities) {
      const from = `/${service}/${city}`
      if (!handled.has(from)) out.push({ from, to: target(city), reason: 'borttagen stadssida för tjänst' })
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

/**
 * Category slugs from before the ten current ones, used as `/byraer/kategori/<slug>` and
 * `/byraer/<city>/<slug>`. null: no current category answers, so the full list does.
 */
const OLD_CATEGORY_SLUGS: Record<string, string | null> = {
  webb: 'webbutveckling',
  'e-handel': 'ehandel',
  design: 'grafisk-design',
  tryck: 'grafisk-design',
  reklam: 'digital-marknadsforing',
  media: 'digital-marknadsforing',
  kommunikation: null,
  pr: null,
  fotografering: null,
}

const oldCategoryTarget = (path: string): string | null => {
  const [, place, slug] = /^\/byraer\/([^/]+)\/([^/]+)$/.exec(path) ?? []
  if (!place || !slug || !Object.hasOwn(OLD_CATEGORY_SLUGS, slug)) return null
  if (place !== 'kategori') return `/byraer/${place}`
  const current = OLD_CATEGORY_SLUGS[slug]
  return current ? `/byraer/kategori/${current}` : '/byraer'
}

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
  const category = oldCategoryTarget(path)
  if (category) return category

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
