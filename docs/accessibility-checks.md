# Accessibility checks

Pull requests and pushes to `main` audit the compiled commit, independently of
when hosting publishes it. The audit uses the real application in six public
routes at 390 and 1440 pixels in light and dark mode. `axe-core` checks WCAG 2 A,
AA and WCAG 2.1 AA rules. Every reported violation, failed page or unexpected
network request fails the job; reports remain available as a workflow artifact.

The audit build uses `https://fixture.invalid` for Supabase. A synthetic public
agency response is provided, and the wizard's `lead_landing_viewed` telemetry
event is discarded locally. All other external requests are blocked,
and the runner does not submit forms, create accounts or send messages. This
keeps production data and credentials out of the commit gate.

## Run the commit gate locally

Install the pinned tools in a temporary directory, separately from application
dependencies, and install their Chromium build:

```sh
npm install --prefix /tmp/updro-a11y-tools --no-audit --no-fund @axe-core/playwright@4.14.1 playwright@1.65.2
/tmp/updro-a11y-tools/node_modules/.bin/playwright install chromium
VITE_SUPABASE_URL=https://fixture.invalid VITE_SUPABASE_PUBLISHABLE_KEY=offline-a11y-anon VITE_SUPABASE_PROJECT_ID=fixture bunx vite build --mode accessibility
UPDRO_A11Y_TOOLS=/tmp/updro-a11y-tools node scripts/audit-accessibility.mjs
```

`UPDRO_A11Y_DIST`, `UPDRO_A11Y_OUTPUT`, `UPDRO_A11Y_PORT` and
`UPDRO_A11Y_CHROME` can select an isolated build, report directory, local port or
an existing Chromium executable. The default report directory is `a11y-reports`.
`UPDRO_A11Y_ROUTES=/publicera` limits a targeted rerun to routes from the default
list; CI always uses the complete list.

The daily and manually requested Lighthouse job checks the published site
separately. It requires an accessibility score of 100 on each route and reports
failure normally. A successful local check does not claim that a deployment has
completed or that all manual accessibility criteria have been met.

For UI changes, also verify keyboard focus, skip navigation, modal dismissal,
form errors, narrow screens and assistive-technology announcements. Automated
audits cannot establish complete accessibility conformance by themselves.
