import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ArticlePage from './ArticlePage'
import RouteSeoGuard from '../RouteSeoGuard'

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
  it('does not show the previous article or its canonical while the next article loads', async () => {
    let resolveNext!: (value: ReturnType<typeof article>) => void
    const pending = new Promise<ReturnType<typeof article>>(resolve => { resolveNext = resolve })
    readArticle.mockImplementation(slug => slug === 'forsta-artikeln' ? Promise.resolve(article(slug, 'Första artikeln')) : pending)
    renderRoute('/artiklar/forsta-artikeln')
    await screen.findByRole('heading', { level: 1, name: 'Första artikeln' })
    expect(document.title).toBe('Första artikeln | Updro')
    fireEvent.click(screen.getByRole('link', { name: 'Nästa artikel' }))
    expect(screen.queryByRole('heading', { level: 1, name: 'Första artikeln' })).not.toBeInTheDocument()
    expect(document.querySelector('link[rel=canonical]')).toBeNull()
    await act(async () => resolveNext(article('andra-artikeln', 'Andra artikeln')))
    await screen.findByRole('heading', { level: 1, name: 'Andra artikeln' })
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/andra-artikeln')
    const schema = JSON.parse(document.getElementById('articlepage-schema-0')!.textContent!)
    expect(schema.dateModified).toBe('2026-11-18')
    expect(schema.image).toMatch(/^https:\/\//)
  })

  it('marks a confirmed missing article noindex and gives it its own error metadata', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    readArticle.mockResolvedValue({ data: null, error: null })
    renderRoute('/artiklar/en-artikel-som-inte-finns')
    await screen.findByRole('heading', { name: '404 – sidan hittades inte' })
    expect(document.querySelector('meta[name=robots]')).toHaveAttribute('content', 'noindex, nofollow')
    expect(document.querySelector('link[rel=canonical]')).toHaveAttribute('href', 'https://updro.se/artiklar/en-artikel-som-inte-finns')
    expect(document.querySelector('meta[name=prerender-status-code]')).toHaveAttribute('content', '404')
    expect(document.title).toBe('Sidan hittades inte (404) | Updro')
  })
})
