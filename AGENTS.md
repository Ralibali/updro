# Project implementation rules

- Keep pending offer-revision RPC contracts narrowly typed in their calling module and validate responses at runtime; never edit generated database types to imply an unapplied migration exists.
- The web app runs on TanStack Start with file routes in `src/routes/`; one file per page, auth guards (`ProtectedRoute`) on the route file. Why: pages render on the server, so status codes and head tags are real.
- Navigation code imports from `@/lib/router-compat` (react-router call style over TanStack Router); tests import `MemoryRouter`, `Routes`, `Route` from `@/test/router`. Why: one place owns the differences between the two routers.
- Query strings are plain strings (`src/lib/searchParams.ts`); never rely on TanStack's JSON search parsing. Why: the app compares values such as `"true"` as text.
- The full SEO catalogue is server-only (`*.server.ts`, read through `src/lib/seoHead.functions.ts` and the sitemap routes); browser chunks must not import `seoStatic` or `seoDeepEnrichment`. Why: the build fails if the catalogue reaches a browser chunk.
- Canonical and legacy redirects, 404 for unknown addresses and sitemaps are answered by the server (root route `beforeLoad`, route loaders, `src/routes/sitemap*.xml.ts`), not by static files. Why: the old prerender and `_redirects` relied on a host that did not execute them.
- No module-scope `window`, `document` or storage access in code a route can import. Why: route modules are evaluated on the server.
- Edge functions with a schedule, a webhook, payments, registration or their own tests stay in `supabase/functions/`; admin-only helpers may be server functions (`src/lib/*.functions.ts` + `*.server.ts`). Why: fixed URLs and tested release paths must not move with the framework.

## Arbeta så här

- Läs öppna PR:er som rör samma sida. Har någon redan börjat, fortsätt där.
- Skriv vad köparen eller byrån ska kunna göra när ändringen är klar. Kör det flödet före ändringen och samma kontroll efter.
- Syns ändringen för köparen eller byrån, kontrollera den i 390 pixlars bredd och bifoga bilden i PR:en.
- Kör testerna för det du ändrat en gång och hela sviten en gång i slutet: `bun run lint`, `bun run typecheck`, `bun run test` och `bun run build`. Betalning, databas och utskick kontrollerar du så mycket som behövs.
- Skriv PR:er och svar på svenska.

## Publicering

- updro.se visar det som Christoffer har publicerat i Lovable. Vercel bygger `main` till updro.vercel.app, men domänen pekar inte dit (kontrollerat 22 december 2026).
- Kontrollera på updro.se att ändringen syns. Ett grönt bygge räcker inte.
- Databasändringar och funktioner under `supabase/` följer inte med. Avsluta PR:en med det som ska köras för hand, eller skriv "inget".

## Fasta regler

- Updro och Aurora Media har skilda roller. Syns Aurora Media i en jämförelse på Updro ska kopplingen stå där.
