import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { useLocation } from '@/lib/router-compat'
import { PRICE_GUIDES } from '@/lib/priceGuideData'
import { resolveWizardCategory } from '@/lib/wizardPrefill'
import PriceGuidePage from './PriceGuidePage'

vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/components/Footer', () => ({ default: () => null }))
vi.mock('@/hooks/usePageTracking', () => ({ trackClick: vi.fn() }))

const Wizard = () => {
  const { search, state } = useLocation()
  return <p>{decodeURIComponent(search)} · {(state as { projectBrief?: string } | null)?.projectBrief}</p>
}

describe('PriceGuidePage', () => {
  it('takes the text and the category from the top of the page to the brief', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(
      <MemoryRouter initialEntries={['/priser/google-ads']}>
        <Routes>
          <Route path="/priser/:slug" element={<PriceGuidePage />} />
          <Route path="/publicera" element={<Wizard />} />
        </Routes>
      </MemoryRouter>,
    )
    fireEvent.change(await screen.findByLabelText('Beskriv ditt projekt'), { target: { value: 'Annonser för en webbutik' } })
    fireEvent.click(screen.getByRole('button', { name: /Få offerter gratis/ }))
    expect(await screen.findByText(/kategori=Digital\+marknadsföring · Annonser för en webbutik/)).toBeTruthy()
  })

  it('knows the form category of every price guide', () => {
    for (const guide of PRICE_GUIDES) expect(resolveWizardCategory(guide.wizardCategoryQuery), guide.slug).not.toBe('')
  })
})
