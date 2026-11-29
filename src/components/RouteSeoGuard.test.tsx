import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import RouteSeoGuard from './RouteSeoGuard'

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('[data-test-seo]').forEach(node => node.remove())
})

it('keeps the initial graph on the matching URL and drops it only when the page changes', () => {
  const graph = document.createElement('script')
  graph.type = 'application/ld+json'
  graph.dataset.updroSeoRoute = '/seo/pris'
  graph.dataset.testSeo = 'graph'
  const independent = document.createElement('script')
  independent.type = 'application/ld+json'
  independent.dataset.testSeo = 'independent'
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
