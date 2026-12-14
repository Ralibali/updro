import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ArticlePage from './ArticlePage'
import RouteSeoGuard from '../RouteSeoGuard'
import { ARTICLES } from '@/lib/seoArticles'

const { readArticle } = vi.hoisted(() => ({ readArticle: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => {
  let slug = ''
  const query = {
    select: () => query,
    eq: (field: string, value: string) => { if (field === 'slug') slug = value; return query },
    maybeSingle: () => readArticle(slug),
    order: () => Promise.resolve({ data: [] }),
  }
  return query
} } }))
vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/components/ContentToc', () => ({ default: () => null }))
vi.mock('./editorialPage', () => ({ editorialPage: (Page: unknown) => Page, useEditorialContent: (source: unknown) => source }))
beforeEach(() => {
  readArticle.mockReset()
  vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  document.head.querySelectorAll('script[data-updro-seo-route],meta,link[rel=canonical]').forEach(node => node.remove())
})

const article = (slug: string, title: string) => ({
  data: { slug, h1: title, meta_title: `${title} | Updro`, meta_desc: 'Guidebeskrivning.', published_date: '2026-01-15', updated_date: '2026-11-18',
    sections: [{ heading: 'Underlag', content: 'Publicerat innehåll.' }], faq: [], related_links: [], intro: 'En publicerad artikel.', category: 'Webbutveckling' },
  error: null,
})

function renderRoute(path: string) {
  return render(<MemoryRouter initialEntries={[path]}><RouteSeoGuard />
    <Link to="/artiklar/andra-artikeln">Nästa artikel</Link>
    <Routes><Route path="/artiklar/:slug" element={<ArticlePage />} /></Routes>
  </MemoryRouter>)
}

describe('article route metadata', () => {
  it.each([
    ['a returned API error', () => Promise.resolve({ data: null, error: { message: 'Temporary API outage' } })],
    ['a rejected network request', () => Promise.reject(new Error('Network unavailable'))],
    ['an invalid article response', () => Promise.resolve({ data: { slug: 'publicerad-cms-artikel' }, error: null })],
  ])('does not turn a published CMS article into a noindex 404 after %s, and permits retry', async (_label, fail) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'index, follow'
    const canonical = document.createElement('link')
    canonical.rel = 'canonical'
    canonical.href = 'https://updro.se/artiklar/publicerad-cms-artikel'
    document.head.append(robots, canonical)
    readArticle.mockImplementationOnce(fail).mockResolvedValue(article('publicerad-cms-artikel', 'Publicerad CMS-artikel'))

    renderRoute('/artiklar/publicerad-cms-artikel')
    await screen.findByRole('heading', { name: 'Artikeln kunde inte hämtas' })
    expect(screen.queryByRole('heading', { name: '404 – sidan hittades inte' })).not.toBeInTheDocument()
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'index, follow')
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/publicerad-cms-artikel')
    expect(document.querySelector('meta[name=prerender-status-code]')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    await screen.findByRole('heading', { level: 1, name: 'Publicerad CMS-artikel' })
    expect(readArticle).toHaveBeenCalledTimes(2)
    expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toMatch(/^index, follow/)
  })

  it('continues to show a bundled article when the CMS is unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    readArticle.mockResolvedValue({ data: null, error: { message: 'Temporary API outage' } })
    const fallback = ARTICLES[0]
    renderRoute('/artiklar/' + fallback.slug)
    await screen.findByRole('heading', { level: 1, name: fallback.h1 })
    expect(screen.queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument()
    expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toMatch(/^index, follow/)
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/' + fallback.slug)
  })

  it('shows the revised price guide when no CMS row exists, with real dates and visible source links', async () => {
    readArticle.mockResolvedValue({ data: null, error: null })
    renderRoute('/artiklar/vad-kostar-en-hemsida-2026')

    await screen.findByRole('heading', { level: 1, name: 'Vad kostar en hemsida 2026? Räkna på din budget' })
    expect(screen.getByText('Illustrativa budgetexempel, inte marknadspriser.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Google Search Central: SEO Starter Guide' }))
      .toHaveAttribute('href', 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide')
    expect(screen.getByRole('link', { name: 'W3C WAI: Planning and Policies Overview' }))
      .toHaveAttribute('href', 'https://www.w3.org/WAI/planning/')
    expect(screen.queryByText('Nästa granskning:')).not.toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/spara 50%|betalar sig ofta inom månader|baserad på oberoende marknadsdata/)
    expect(document.querySelector('link[rel=canonical]'))
      .toHaveAttribute('href', 'https://updro.se/artiklar/vad-kostar-en-hemsida-2026')
    await waitFor(() => {
      const schema = JSON.parse(document.getElementById('articlepage-schema-0')?.textContent || 'null')
      expect(schema).toMatchObject({ datePublished: '2026-01-15', dateModified: '2026-12-14' })
    })
  })

  it('does not replace the new article when the previous request fails after navigation', async () => {
    let rejectPrevious!: (reason: Error) => void
    const pending = new Promise((_, reject) => { rejectPrevious = reject })
    readArticle.mockImplementation(slug => slug === 'forsta-artikeln' ? pending : Promise.resolve(article(slug, 'Andra artikeln')))
    renderRoute('/artiklar/forsta-artikeln')
    await waitFor(() => expect(readArticle).toHaveBeenCalledWith('forsta-artikeln'))
    fireEvent.click(screen.getByRole('link', { name: 'Nästa artikel' }))
    await screen.findByRole('heading', { level: 1, name: 'Andra artikeln' })
    await act(async () => rejectPrevious(new Error('Late network failure')))
    expect(screen.getByRole('heading', { level: 1, name: 'Andra artikeln' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Försök igen' })).not.toBeInTheDocument()
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/andra-artikeln')
    expect(document.querySelector('meta[name=robots]')?.getAttribute('content')).toMatch(/^index, follow/)
  })

  it('marks a genuinely absent article noindex when a successful retry confirms it is missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    readArticle.mockResolvedValueOnce({ data: null, error: { message: 'Temporary API outage' } }).mockResolvedValue({ data: null, error: null })
    renderRoute('/artiklar/en-artikel-som-inte-finns')
    fireEvent.click(await screen.findByRole('button', { name: 'Försök igen' }))
    await screen.findByRole('heading', { name: '404 – sidan hittades inte' })
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
    expect(document.querySelector('meta[name=prerender-status-code]')).toHaveAttribute('content', '404')
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/en-artikel-som-inte-finns')
  })

  it('does not show the previous article or its canonical while the next article loads', async () => {
    let resolveNext!: (value: ReturnType<typeof article>) => void
    const pending = new Promise<ReturnType<typeof article>>(resolve => { resolveNext = resolve })
    readArticle.mockImplementation(slug => slug === 'forsta-artikeln' ? Promise.resolve(article(slug, 'Första artikeln')) : pending)
    renderRoute('/artiklar/forsta-artikeln')
    await screen.findByRole('heading', { level: 1, name: 'Första artikeln' })
    await waitFor(() => {
      expect(document.title).toBe('Första artikeln | Updro')
      expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/forsta-artikeln')
    })
    fireEvent.click(screen.getByRole('link', { name: 'Nästa artikel' }))
    await waitFor(() => {
      expect(screen.queryByRole('heading', { level: 1, name: 'Första artikeln' })).not.toBeInTheDocument()
      expect(document.querySelector('link[rel=canonical]')).toBeNull()
    })
    await act(async () => resolveNext(article('andra-artikeln', 'Andra artikeln')))
    await screen.findByRole('heading', { level: 1, name: 'Andra artikeln' })
    await waitFor(() => {
      expect(document.title).toBe('Andra artikeln | Updro')
      expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/andra-artikeln')
      const schema = JSON.parse(document.getElementById('articlepage-schema-0')?.textContent || 'null')
      expect(schema).toMatchObject({ headline: 'Andra artikeln', dateModified: '2026-11-18', image: expect.stringMatching(/^https:\/\//) })
    })
  })

  it('marks a confirmed missing article noindex and gives it its own error metadata', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    readArticle.mockResolvedValue({ data: null, error: null })
    renderRoute('/artiklar/en-artikel-som-inte-finns')
    await screen.findByRole('heading', { name: '404 – sidan hittades inte' })
    await waitFor(() => {
      expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
      expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/en-artikel-som-inte-finns')
      expect(document.querySelector('meta[name=prerender-status-code]')).toHaveAttribute('content', '404')
      expect(document.title).toBe('Sidan hittades inte (404) | Updro')
    })
  })
})
