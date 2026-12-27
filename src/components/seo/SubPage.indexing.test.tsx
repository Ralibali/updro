import { render } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from '@/test/router'
import SubPage from './SubPage'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/components/shared/InlineBriefForm', () => ({ default: () => null }))
vi.mock('./SEOLeadCTA', () => ({ default: () => null }))
vi.mock('./SchemaMarkup', () => ({ default: () => null }))
vi.mock('./editorialPage', () => ({
  editorialPage: (page: unknown) => page,
  useEditorialContent: (source: unknown) => source,
}))

const previousHead = document.head.innerHTML
afterEach(() => { document.head.innerHTML = previousHead })

it.each([
  { path: '/seo/linkoping', expected: 'noindex, follow' },
  { path: '/grafisk-design/malmo', expected: 'index, follow' },
])('sätter rätt indexering i klienten på $path', ({ path, expected }) => {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:category/:sub" element={<SubPage />} />
      </Routes>
    </MemoryRouter>,
  )

  const robots = document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]')
  expect(robots).toHaveLength(1)
  expect(robots[0]?.content.startsWith(expected)).toBe(true)
  expect(document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe(`https://updro.se${path}`)
})
