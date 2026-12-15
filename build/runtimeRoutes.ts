import { CATEGORY_DEFINITIONS } from '../supabase/functions/_shared/categories'

const uuid = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
const adminSections = [
  'innehallsplan', 'prospektering', 'nyhetsbrev', 'anvandare', 'byraer',
  'uppdrag', 'offerter', 'notifikationer', 'installningar', 'statistik',
  'guider', 'artikelgenerator', 'stripe', 'audit', 'besokare',
  'marketplace-health', 'edge-funktioner', 'ads-ai', 'ai-synlighet',
]
const categorySlugs = [...new Set(CATEGORY_DEFINITIONS.flatMap(category =>
  [category.slug, ...category.aliases].filter(slug => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)),
))]

/** These are entry points, not authorization rules. ProtectedRoute and RLS still apply. */
export const runtimeRewrites = [
  { source: `/admin/(${adminSections.join('|')})`, destination: '/admin/index.html' },
  { source: `/admin/anvandare/(${uuid})`, destination: '/admin/index.html' },
  { source: '/dashboard/buyer/(uppdrag|chatt|profil)', destination: '/dashboard/buyer/index.html' },
  { source: `/dashboard/buyer/uppdrag/(${uuid})`, destination: '/dashboard/buyer/index.html' },
  { source: '/dashboard/supplier/(uppdrag|offerter|kundportal|chatt|profil|fakturering|bjud-in)', destination: '/dashboard/supplier/index.html' },
  { source: `/dashboard/supplier/uppdrag/(${uuid})`, destination: '/dashboard/supplier/index.html' },
  { source: `/publicera/(${categorySlugs.join('|')})`, destination: '/app.html' },
  // The public middleware checks current public data before these two rules run.
  { source: '/byra/([^/]+)', destination: '/app.html' },
  { source: '/artiklar/([^/]+)', destination: '/app.html' },
]

export function runtimeDocument(pathname: string): string | undefined {
  return runtimeRewrites.find(rule => new RegExp(`^${rule.source}$`).test(pathname))?.destination
}
