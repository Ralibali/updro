import { Suspense } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/components/Navbar', () => ({ default: () => <nav>Nav</nav> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer>Footer</footer> }))
vi.mock('@/hooks/useAgencyDirectory', () => ({ useAgencyDirectory: () => ({ agencies: [], shown: [], loading: false, error: null, retry: () => {} }) }))
vi.mock('./SchemaMarkup', () => ({ default: () => null }))
vi.mock('./SEOLeadCTA', () => ({ default: () => null }))
vi.mock('@/lib/seoHelpers', () => ({
  setSEOMeta: () => {},
  getOgImage: () => '',
}))

import { useLocation } from '@/test/router'
import PillarPage from './PillarPage'

vi.mock('@/lib/analytics', () => ({ trackLeadStarted: () => {} }))
vi.mock('@/hooks/usePageTracking', () => ({ trackClick: () => {} }))

const LocationProbe = () => {
  const location = useLocation()
  return <p data-testid="location" data-brief={(location.state as { projectBrief?: string } | null)?.projectBrief}>{location.pathname + location.search}</p>
}

const renderPillar = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/:category" element={<Suspense><PillarPage /></Suspense>} />
        <Route path="/publicera" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>,
  )

describe('PillarPage directory fallback', () => {
  it('tar med briefen och kategorin från en tom byrålista in i wizarden', async () => {
    renderPillar('/webbutveckling')
    fireEvent.change(await screen.findByLabelText('Beskriv ditt projekt'), { target: { value: 'Ny hemsida för bageri' } })
    fireEvent.click(screen.getByRole('button', { name: /Få offerter gratis/ }))
    expect(screen.getByTestId('location')).toHaveAttribute('data-brief', 'Ny hemsida för bageri')
    expect(screen.getByTestId('location')).not.toHaveTextContent('beskrivning=')
    expect(screen.getByTestId('location')).toHaveTextContent(
      '/publicera?kategori=Webbutveckling',
    )
  })
})
