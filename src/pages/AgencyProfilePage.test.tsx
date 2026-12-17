import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AgencyProfilePage from './AgencyProfilePage'

const { readPublic } = vi.hoisted(() => ({ readPublic: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: () => ({ eq: () => ({ maybeSingle: readPublic }) }) } }))
vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('script[data-updro-seo-route],meta,link[rel=canonical]').forEach(node => node.remove())
})

describe('public agency destinations', () => {
  it('keeps the confirmed QA route out of public profiles and removes the previous agency schema', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
    readPublic.mockClear()
    readPublic.mockResolvedValue({ data: {
      company_name: 'Testverkstaden AB', slug: 'testverkstaden', city: 'Lund',
      bio: 'En riktig verksamhet som arbetar med testning.', categories: ['Webbutveckling'], review_count: 0,
    }, error: null })
    render(<MemoryRouter initialEntries={['/byra/testverkstaden']}>
      <Link to="/byra/test-test-bd4758">Öppna annan profil</Link>
      <Routes><Route path="/byra/:slug" element={<AgencyProfilePage />} /></Routes>
    </MemoryRouter>)
    await screen.findByRole('heading', { name: 'Testverkstaden AB' })
    await waitFor(() => expect(document.getElementById('agency-jsonld')).not.toBeNull())
    fireEvent.click(screen.getByRole('link', { name: 'Öppna annan profil' }))
    await screen.findByRole('heading', { name: '404 – sidan hittades inte' })
    expect(readPublic).toHaveBeenCalledTimes(1)
    expect(document.getElementById('agency-jsonld')).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Testverkstaden AB' })).not.toBeInTheDocument()
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe('noindex, nofollow')
    consoleError.mockRestore()
  })

  it('identifies website and portfolio links supplied by the agency', async () => {
    readPublic.mockResolvedValue({ data: {
      company_name: 'Byrå AB', slug: 'byra', city: 'Lund', bio: 'Vår byrå i Lund.',
      categories: ['Webbutveckling'], website_url: 'https://example.se',
      portfolio_urls: ['https://example.se/case'], review_count: 0,
    }, error: null })
    render(<MemoryRouter initialEntries={['/byra/byra']}><Routes><Route path="/byra/:slug" element={<AgencyProfilePage />} /></Routes></MemoryRouter>)
    for (const name of [/Besök byråns hemsida/, 'example.se/case']) {
      const link = await screen.findByRole('link', { name })
      expect(link.getAttribute('rel')?.split(' ')).toContain('ugc')
    }
  })

  it('renders only web URLs from a profile and excludes an unsafe website from JSON-LD', async () => {
    readPublic.mockResolvedValue({ data: {
      company_name: 'Testbyrå', slug: 'testbyra', city: 'Stockholm', bio: 'En offentlig presentation.',
      categories: ['Webbutveckling'], portfolio_urls: ['javascript:alert(1)', 'data:text/html,hi', 'https://example.se/case'],
      website_url: 'javascript:alert(1)', review_count: 0,
    }, error: null })
    render(<MemoryRouter initialEntries={['/byra/testbyra']}><Routes><Route path="/byra/:slug" element={<AgencyProfilePage />} /></Routes></MemoryRouter>)
    await screen.findByRole('heading', { name: 'Testbyrå' })
    expect(screen.getByRole('link', { name: 'example.se/case' })).toHaveAttribute('href', 'https://example.se/case')
    expect(screen.queryByRole('link', { name: /Besök byråns hemsida/ })).not.toBeInTheDocument()
    expect([...document.querySelectorAll('a')].some(link => /^(javascript|data):/.test(link.href))).toBe(false)
    await waitFor(() => expect(document.getElementById('agency-jsonld')).not.toBeNull())
    expect(JSON.parse(document.getElementById('agency-jsonld')!.textContent!).sameAs).toBeUndefined()
  })
})
