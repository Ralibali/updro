import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from '@/test/router'
import RouteSeoGuard from './RouteSeoGuard'

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('[data-test-seo]').forEach(node => node.remove())
})

it('keeps the initial graph on the matching URL and drops it only when the page changes', () => {
  const graph = document.createElement('script')
  graph.type = 'application/ld+json'
  graph.dataset["updroSeoRoute"] = '/seo/pris'
  graph.dataset["testSeo"] = 'graph'
  const independent = document.createElement('script')
  independent.type = 'application/ld+json'
  independent.dataset["testSeo"] = 'independent'
  document.head.append(graph, independent)
  render(<MemoryRouter initialEntries={['/seo/pris/']}><RouteSeoGuard />
    <Link to="/seo/pris?utm_source=test">Samma sida</Link>
    <Link to="/byraer">Hitta byråer</Link>
  </MemoryRouter>)
  expect(graph.isConnected).toBe(true)
  fireEvent.click(screen.getByText('Samma sida'))
  expect(graph.isConnected).toBe(true)
  fireEvent.click(screen.getByText('Hitta byråer'))
  expect(graph.isConnected).toBe(false)
  expect(independent.isConnected).toBe(true)
})

it('removes the host fallback canonical while a different route is still loading', () => {
  const canonical = document.createElement('link')
  canonical.rel = 'canonical'
  canonical.href = 'https://updro.se/'
  canonical.dataset["testSeo"] = 'canonical'
  const ogUrl = document.createElement('meta')
  ogUrl.setAttribute('property', 'og:url')
  ogUrl.content = 'https://updro.se/'
  ogUrl.dataset["testSeo"] = 'og'
  document.head.append(canonical, ogUrl)
  render(<MemoryRouter initialEntries={['/artiklar/en-publicerad-artikel']}><RouteSeoGuard /></MemoryRouter>)
  expect(canonical.isConnected).toBe(false)
  expect(ogUrl.isConnected).toBe(false)
})
