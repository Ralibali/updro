import { render, screen, cleanup } from '@testing-library/react'
import { MemoryRouter } from '@/test/router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HittaWebbbyraPage, HittaSeoByraPage, HittaDigitalByraPage } from './SEOLandingPages'
import { getAllStaticSeoRoutes, renderStaticHtml } from '@/lib/seoStatic'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
afterEach(cleanup)

// The router writes spaces as + and the static page as %20. Both open the same form.
const target = (href?: string | null) => {
  const url = new URL(href ?? '', 'https://updro.se')
  return [url.pathname, ...url.searchParams]
}

describe('service landing page handoff', () => {
  it.each([
    [HittaWebbbyraPage, 'Webbutveckling'],
    [HittaSeoByraPage, 'SEO'],
    [HittaDigitalByraPage, 'Digital marknadsföring'],
  ])('keeps the selected service and starter brief', (Page, category) => {
    render(<MemoryRouter><Page /></MemoryRouter>)
    const url = new URL(screen.getByRole('link', { name: 'Beskriv ditt projekt gratis' }).getAttribute('href')!, 'https://updro.se')
    expect(url.searchParams.get('kategori')).toBe(category)
    expect(url.searchParams.get('beskrivning')).toContain('Vi behöver hjälp')
  })

  it.each([
    [HittaWebbbyraPage, '/hitta-webbyra'],
    [HittaDigitalByraPage, '/hitta-digital-byra'],
  ])('delivers the complete buyer guide and the same enquiry handoff before JavaScript', (Page, path) => {
    const { container } = render(<MemoryRouter><Page /></MemoryRouter>)
    const route = getAllStaticSeoRoutes().find(page => page.path === path)!
    const html = renderStaticHtml('<html><head></head><body><div id="root"></div></body></html>', route)
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const normalize = (text: string | null) => text?.replace(/\s+/g, ' ').trim() ?? ''
    const delivered = normalize(doc.querySelector('main')?.textContent ?? '')

    expect(doc.querySelectorAll('h1')).toHaveLength(1)
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://updro.se' + path)
    for (const element of container.querySelectorAll('main p, main h2')) {
      expect(delivered, `Missing visible content on ${path}`).toContain(normalize(element.textContent))
    }
    const clientCta = screen.getByRole('link', { name: 'Beskriv ditt projekt gratis' })
    const staticCta = [...doc.querySelectorAll('main a')].find(link => link.textContent === 'Beskriv ditt projekt gratis')
    expect(target(staticCta?.getAttribute('href'))).toEqual(target(clientCta.getAttribute('href')))
    expect(doc.querySelector('main [aria-hidden=true]')).toBeNull()
  })
})
