import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from '@/test/router'
import ComparisonPage from './ComparisonPage'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('./SEOLeadCTA', () => ({ default: () => null }))
vi.mock('@/pages/NotFound', () => ({ default: () => <h1>Sidan hittades inte</h1> }))

// MemoryRouter slutför navigering direkt. Återskapa mellanläget där adressen
// har bytts till formulärets men jämförelsen fortfarande är monterad.
vi.mock('@/lib/router-compat', async importOriginal => {
  const router = await importOriginal<typeof import('@/lib/router-compat')>()
  return { ...router, useLocation: () => ({ ...router.useLocation(), pathname: '/publicera' }) }
})

function showComparison(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:slug" element={<ComparisonPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

it('behåller jämförelsen och rätt kategori medan offertformuläret laddas', () => {
  showComparison('/basta-ehandel-byran')
  expect(screen.queryByText('Sidan hittades inte')).toBeNull()
  expect(screen.getByRole('link', { name: 'Jämför offerter gratis' }).getAttribute('href'))
    .toBe('/publicera?kategori=E-handel')
})

it('visar fortfarande felsidan för en okänd jämförelse', () => {
  showComparison('/okand-jamforelse')
  expect(screen.getByText('Sidan hittades inte')).toBeInTheDocument()
})
