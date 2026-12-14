# Updro quality review — 2026-12-05

Baseline: `19d1b477032f560482ab3dac4af7200e18a1f42d` on `main`.
The release keeps the approved Juice design and improves the application behind
the public website and the buyer, supplier and administrator workspaces.

## Functional changes

- Password recovery waits for authentication initialization and handles recovery
  events that arrived before the page mounted. Expired links, account changes,
  interrupted requests and retry states have explicit behavior.
- Login and registration unlock correctly after a failed network request. A
  successful account operation is independent of newsletter and analytics work.
- A refreshed authentication token preserves an in-progress offer and its file.
  Switching accounts still clears the previous account's form state.
- A temporary failure saving a guest project preserves its local draft. Failure
  claiming guest projects does not discard an otherwise valid loaded profile.
- The project wizard explains when a buyer account is required, preserves the
  brief and prevents submission from supplier/admin or unresolved auth states.
- Notifications distinguish loading, empty and failed states, support retries,
  retain unread status after a failed update and reject unsafe destinations.
  Late responses from a previous account cannot redirect the current user.
- Offline handling caches only successful public pages and static assets.
  Private paths, encoded/case variants, malformed paths, token/query URLs and API
  operations stay outside the page cache. Storage is bounded, stale private
  documents cannot become the fallback, and cache failures do not break a
  successful network response. A dedicated offline page provides a retry action.

## SEO and content

The production build now reads all published CMS articles with stable pagination
and an explicit public field selection. Article normalization is shared between
the build and the client. A route change clears the previous article and its
metadata while loading; confirmed missing articles receive the application's
404/noindex treatment.

Public agency profiles receive their own static documents. Profiles need a real
company name, description and service categories for indexing; obvious demo or
empty registrations remain usable without being advertised as search results.
The build and client share this decision. Public links are validated, CMS text
is rendered safely and page-specific structured data is replaced and cleaned up
without duplicate Article/Breadcrumb/FAQ entities.

The reviewed public data produced 566 prerendered route documents, 29 legacy
redirect documents, 307 indexable sitemap URLs, 44 article detail pages and 13
agency profiles. Five agency profiles were indexable; eight were noindex. Counts
can change when public content is edited. Only the home page preloads its hero
image, with the same responsive selection as the actual image.

## Accessibility and regression protection

The skip-navigation control focuses the current main landmark, or the first H1
on editorial pages without one. About-page definition lists use valid semantic
groups. Dialog close controls have a larger touch target and a Swedish label.
The cookie-policy link has a descriptive label. Existing reduced-motion support
is preserved.

The release preparation passed **665 tests in 109 files**, ESLint, application
and build TypeScript checks, the schema contract for six tables/seventeen RPCs,
and the local AI-visibility database permission/revision/reservation checks.
The production build and Bun 1.2 frozen install with install scripts also passed.
Database verification uses an isolated local database, not production writes.

The accessibility workflow now audits the compiled commit on pushes and pull
requests. It uses synthetic public data and blocks external backend calls. Its
six routes, two widths and two themes form 24 scenarios. Scheduled/manual live
Lighthouse checks are a separate signal so a successful commit audit cannot be
mistaken for confirmation that hosting has published that commit. See
[accessibility-checks.md](accessibility-checks.md) for reproduction and limits.

All 24 scenarios passed with zero axe violations. Targeted browser checks also
verified skip-control focus and the next Tab destination, mobile-menu Escape
and focus restoration, the password-reset layout at 320 pixels in dark mode,
password-field labels/autocomplete, and the supplier publication guard's link
to its workspace. Authenticated checks used isolated fixture accounts.

## Loading and asset changes

Administrative toast UI loads only on admin routes, and notification UI loads
for authenticated users. The home-page price calculator keeps its reduced-motion
aware CSS transition without loading an animation bundle for that effect.

The Archivo font was used only by the Updro wordmark. Its new licensed character
subset is **7,860 bytes instead of 90,104 bytes (91.28% smaller)**. Both variable
axes, glyph outlines, hinting and variation deltas are preserved. The generation
script verifies 996 HarfBuzz shaping comparisons and reproducible output; the
modified font has its own family name and includes the original OFL license.
See [subset-wordmark-font.py](../scripts/subset-wordmark-font.py) for rebuilding.

### Controlled mobile lab comparison

Both application versions were served locally with gzip, the same browser and
mobile Lighthouse settings, and isolated public fixtures. The baseline uses the
commit identified above. These are lab observations, not live CDN or field-data
scores. Measurements ran without concurrent build/test jobs.

| Check | Baseline | Release |
| --- | ---: | ---: |
| Performance | 80 | 88 |
| Accessibility | 100 | 100 |
| Best Practices | Not comparable | 100 |
| SEO | 92 | 100 |
| First Contentful Paint | 2.4 s | 2.4 s |
| Largest Contentful Paint | 4.1 s | 3.4 s |
| Total Blocking Time | 200 ms | 70 ms |
| Cumulative Layout Shift | 0.031 | 0.031 |

The baseline Best Practices score was affected by fixture instrumentation placed
before the charset declaration. The harness was corrected; that score change is
not attributed to application work. The release's mobile LCP still has room to
improve, so the lab result is not described as perfect performance.

Actual bundled JavaScript was also measured by following all static imports and
compressing every file with gzip level 9. The initial dependency closure changed
from 200,261 to 206,994 compressed bytes (+3.36%) alongside the security upgrades.
Including the home page's deferred calculator, FAQ and CTA sections, the closure
fell from 261,738 to 228,226 bytes (**12.80% smaller**). These JavaScript figures
exclude the separate font saving above. Recording both closures avoids presenting
a move between chunks as a reduction in total work.

## Dependency maintenance

The verified upgrades include React Router 7.18.7, Zod 4.6.7, Vite 6.4.6,
Vitest 4.1.12 and PostCSS 8.5.34. React remains on 18, TypeScript on 5 and
ESLint on 9. Supabase is pinned to the existing 2.98.0. The unused form resolver
was removed. The selector-parser override stays within major 6 for every parent
that uses it. CI explicitly uses Node 22.

The release audit found **zero advisories in production dependencies and no high
or critical advisories in the complete dependency graph**. One moderate advisory
remains in a development-only legacy Drizzle loader dependency: esbuild 0.18.20,
[GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99).
The advisory concerns esbuild's development server. Vite uses the patched
esbuild 0.25.12. An incompatible major override was not used to conceal the
legacy finding. Recheck when Drizzle removes or updates that loader.

## Hosting and measurement limits

The current Lovable host returns a 200 SPA fallback for unknown URLs in ordinary
HTTP requests. Legacy redirect documents work, but those checks have not proved
HTTP 301 redirects. The application's 404/noindex behavior is verified; true
server status/redirect control remains a hosting limitation. Lovable documents
separate rendering for verified crawlers on older Vite applications, so ordinary
HTTP probes do not establish the response received by verified Googlebot traffic.

- [Lovable hosting](https://docs.lovable.dev/features/hosting)
- [Lovable SEO and AI search](https://docs.lovable.dev/features/seo-aeo)
- [Google JavaScript SEO guidance](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)

Automated accessibility and lab performance checks complement manual review.
They do not certify every assistive-technology scenario, production field speed,
search indexing/rank, or every possible account/data combination.
