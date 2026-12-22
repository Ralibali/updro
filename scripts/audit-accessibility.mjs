import { createRequire } from 'node:module'
import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { preview } from 'vite'

// Test tooling is installed separately from the app so it never enters its bundle.
if (!process.env.UPDRO_A11Y_TOOLS) throw new Error('Set UPDRO_A11Y_TOOLS to the directory containing the pinned audit tools.')
const requireTools = createRequire(path.join(process.env.UPDRO_A11Y_TOOLS, 'package.json'))
const { chromium } = requireTools('playwright')
const { default: AxeBuilder } = requireTools('@axe-core/playwright')
const outputDirectory = path.resolve(process.env.UPDRO_A11Y_OUTPUT || 'a11y-reports')
const port = Number(process.env.UPDRO_A11Y_PORT || 4183)
const baseUrl = `http://127.0.0.1:${port}`
const publicRoutes = ['/', '/publicera', '/byraer', '/priser', '/om-oss', '/aterstall-losenord']
const routes = process.env.UPDRO_A11Y_ROUTES?.split(',').map(route => route.trim()) || publicRoutes
if (routes.some(route => !publicRoutes.includes(route))) throw new Error('UPDRO_A11Y_ROUTES must contain public routes from the audit list.')
const widths = [390, 1440]
const themes = ['light', 'dark']
const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'POST, OPTIONS',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info, prefer',
}

// These public profile fixtures are only returned inside the audit browser.
const agencies = [{
  id: '00000000-0000-4000-8000-000000000001',
  slug: 'accessibility-test-agency',
  company_name: 'Tillgänglighetstest Webbyrå',
  city: 'Stockholm',
  is_verified: true,
  categories: ['Webbutveckling'],
  services: ['Webbdesign'],
  bio: 'Syntetisk profil för automatisk granskning av byråkatalogens innehåll och kontroller.',
  avg_rating: 0,
  review_count: 0,
  completed_projects: 0,
  logo_url: null,
  avatar_url: null,
  created_at: '2026-01-01T00:00:00Z',
}]

await mkdir(outputDirectory, { recursive: true })
// The Cloudflare build exports a fetch handler. Vite's default TanStack
// preview expects a different server path. Serve assets and SSR separately.
const staticDir = process.env.UPDRO_A11Y_DIST
const worker = staticDir ? null : (await import('../.output/server/index.mjs')).default
if (!staticDir && typeof worker?.fetch !== 'function') throw new Error('Missing built worker')
const server = await preview({
  configFile: false,
  build: { outDir: staticDir || '.output/public' },
  appType: staticDir ? 'spa' : 'custom',
  preview: { host: '127.0.0.1', port, strictPort: true },
})
let browser
const summary = []

try {
  browser = await chromium.launch({
    executablePath: process.env.UPDRO_A11Y_CHROME || undefined,
    args: ['--disable-dev-shm-usage'],
  })

  for (const routePath of routes) for (const width of widths) for (const theme of themes) {
    const slug = `${routePath === '/' ? 'home' : routePath.slice(1).replaceAll('/', '-')}-${width}-${theme}`
    const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce', colorScheme: theme, serviceWorkers: 'block' })
    const blockedRequests = []
    const pageErrors = []
    const record = { path: routePath, width, theme, violations: 0, error: null }

    try {
      await context.addInitScript(currentTheme => localStorage.setItem('theme', currentTheme), theme)
      // Local assets are the only network requests allowed to leave this browser.
      // An unexpected API or tracking call fails the gate instead of reaching a backend.
      await context.route('**/*', async requestRoute => {
        const request = requestRoute.request()
        const url = new URL(request.url())
        if (worker && url.origin === baseUrl && request.isNavigationRequest() && request.method() === 'GET') {
          try {
            const response = await worker.fetch(new Request(url, { headers: request.headers() }), {}, {
              waitUntil(task) { Promise.resolve(task).catch(error => pageErrors.push(String(error))) },
              passThroughOnException() {},
            })
            return requestRoute.fulfill({
              status: response.status,
              headers: Object.fromEntries(response.headers),
              body: Buffer.from(await response.arrayBuffer()),
            })
          } catch (error) {
            pageErrors.push(String(error))
            console.error(error)
            return requestRoute.abort('failed')
          }
        }
        if (url.origin === baseUrl || url.protocol === 'data:') return requestRoute.continue()
        if (url.hostname === 'fixture.invalid' && url.pathname === '/rest/v1/rpc/get_public_agencies' && ['POST', 'OPTIONS'].includes(request.method())) {
          return requestRoute.fulfill({
            status: request.method() === 'OPTIONS' ? 204 : 200,
            contentType: 'application/json',
            headers: corsHeaders,
            body: request.method() === 'OPTIONS' ? '' : JSON.stringify(agencies),
          })
        }
        // Opening the project wizard records a landing view. Discard that known
        // event locally; any submission or unknown telemetry still fails below.
        if (url.hostname === 'fixture.invalid' && url.pathname === '/rest/v1/click_events') {
          if (request.method() === 'OPTIONS') return requestRoute.fulfill({ status: 204, headers: corsHeaders })
          const event = request.method() === 'POST' ? request.postDataJSON() : null
          if (event?.event_name === 'lead_landing_viewed' && event.path === '/publicera') {
            return requestRoute.fulfill({ status: 201, headers: corsHeaders, body: '' })
          }
        }
        blockedRequests.push(`${request.method()} ${url.origin}${url.pathname}`)
        return requestRoute.abort('blockedbyclient')
      })

      const page = await context.newPage()
      page.on('pageerror', error => pageErrors.push(error.message))
      const response = await page.goto(baseUrl + routePath, { waitUntil: 'networkidle' })
      if (!response?.ok()) throw new Error(`The built route returned HTTP ${response?.status() ?? 'no response'}`)
      await page.getByRole('heading', { level: 1 }).first().waitFor()
      if (routePath === '/byraer') await page.getByText(agencies[0].company_name, { exact: true }).waitFor()
      await page.evaluate(() => document.fonts.ready)

      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      await writeFile(path.join(outputDirectory, `${slug}.json`), JSON.stringify(results, null, 2))
      record.violations = results.violations.length
      if (blockedRequests.length || pageErrors.length) {
        throw new Error([...blockedRequests.map(request => `Blocked unexpected request: ${request}`), ...pageErrors].join('\n'))
      }
      console.log(`${routePath} ${width}px ${theme}: ${results.violations.length} axe violations`)
      for (const violation of results.violations) console.error(`  ${violation.id}: ${violation.nodes.length} affected nodes — ${violation.helpUrl}`)
    } catch (error) {
      record.error = error instanceof Error ? error.message : String(error)
      console.error(`${routePath} ${width}px ${theme}: ${record.error}`)
      await writeFile(path.join(outputDirectory, `${slug}-error.json`), JSON.stringify({ ...record, blockedRequests, pageErrors }, null, 2))
    } finally {
      summary.push(record)
      await context.close()
    }
  }
} finally {
  await browser?.close()
  await server.close()
}

await writeFile(path.join(outputDirectory, 'summary.json'), JSON.stringify(summary, null, 2))
const failed = summary.filter(result => result.violations > 0 || result.error)
if (process.env.GITHUB_STEP_SUMMARY) {
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `## Accessibility of this commit\n\n${summary.length - failed.length}/${summary.length} checks passed with local synthetic data.\n\n| Route | Width | Theme | axe violations | Runtime |\n|---|---:|---|---:|---|\n${summary.map(result => `| ${result.path} | ${result.width} | ${result.theme} | ${result.violations} | ${result.error ? 'Failed; see artifact' : 'OK'} |`).join('\n')}\n\nAutomated checks complement keyboard and assistive-technology review.\n`)
}
if (failed.length) process.exitCode = 1
