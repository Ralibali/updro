# Napkin Runbook

## Curation Rules
- Re-prioritize on every read.
- Keep recurring, high-value notes only.
- Max 10 items per category.
- Each item includes date + "Do instead".

## Execution & Validation (Highest Priority)
1. **[2026-12-27] The full build cannot reach the database from a cloud session**
   Do instead: run lint, types and tests here, and read the build result on the pull request. Prerendering stops on the Supabase host name.
2. **[2026-12-27] Vite fails with EAFNOSUPPORT on `::` in a cloud session**
   Do instead: start it with `--host 127.0.0.1`.

## Domain Behavior Guardrails
1. **[2026-12-27] `click_events` before the crawler filter counts crawlers as visitors**
   Do instead: compare `lead_landing_viewed` only from the day the filter was published, or use `page_views`.
2. **[2026-12-27] A merge to `main` does not change updro.se**
   Do instead: ask Christoffer to publish in Lovable, then check the page on updro.se.
