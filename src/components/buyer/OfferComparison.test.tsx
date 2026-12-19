import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from '@/test/router'
import OfferComparison, { type BuyerOffer } from './OfferComparison'
import { offerClarificationState } from '@/lib/offerClarification'

const offer = (id: string, name: string, overrides: Partial<BuyerOffer> = {}): BuyerOffer => ({
  id, supplier_id: `s-${id}`, title: `Förslag från ${name}`, price: 45_000, delivery_weeks: 6, payment_plan: 'fixed',
  status: 'pending', created_at: '2026-10-01T10:00:00Z', attachment_url: null,
  profiles: { company_name: name, city: 'Malmö' },
  supplier_profiles: { avg_rating: 0, review_count: 0, is_verified: true, has_fskatt: true, credit_check_passed: false, completed_projects: 0 },
  ...overrides,
})

const renderComparison = (offers: BuyerOffer[], handlers = { onAccept: vi.fn(), onShowOffer: vi.fn() }) => {
  render(
    <MemoryRouter>
      <Routes>
        <Route path="/" element={<OfferComparison projectId="p1" budgetRange="10k_50k" offers={offers} {...handlers} />} />
        <Route path="/dashboard/buyer/chatt" element={<ChatDestination />} />
      </Routes>
    </MemoryRouter>,
  )
  return handlers
}

function ChatDestination() {
  const { search, state } = useLocation()
  return <output>{JSON.stringify({ search, state })}</output>
}

afterEach(cleanup)

describe('OfferComparison', () => {
  const offers = [
    offer('a', 'Nordlys', { price: 38_000, delivery_weeks: 8, supplier_profiles: { avg_rating: 4.8, review_count: 5, is_verified: true } }),
    offer('b', 'Kodverket', { price: 62_000, delivery_weeks: 4, created_at: '2026-10-02T10:00:00Z' }),
  ]

  it('puts the open offers side by side with price, budget fit and highlights', () => {
    renderComparison(offers)
    const table = screen.getByRole('table')
    expect(within(table).getByRole('columnheader', { name: /Nordlys/ })).toHaveTextContent('Lägst pris')
    // One rated agency has nothing to beat, so no rating badge is shown.
    expect(within(table).getByRole('columnheader', { name: /Nordlys/ })).not.toHaveTextContent('Högst betyg')
    expect(within(table).getByRole('columnheader', { name: /Kodverket/ })).toHaveTextContent('Snabbast leverans')
    expect(within(table).getByText('Inom din budget')).toBeInTheDocument()
    expect(within(table).getByText('Över din budget')).toBeInTheDocument()
    expect(within(table).getByRole('link', { name: 'Ställ en fråga till Kodverket' })).toHaveAttribute('href', '/dashboard/buyer/chatt?project=p1&user=s-b')
  })

  it('compares estimated hours with a fixed total while preserving the original offer', () => {
    const handlers = renderComparison([offer('a', 'Timbyrån', { price: 800.02, payment_plan: 'hourly' }), { ...offers[1]!, price: 62_000.35 }])
    const input = screen.getByLabelText('Räkna på antal timmar')
    fireEvent.change(input, { target: { value: '12,5' } })
    const estimate = screen.getByRole('rowheader', { name: 'Vid 12,5 timmar' }).closest('tr')!
    expect(estimate.textContent?.replace(/\s/g, '')).toContain('10000,25kr')
    expect(estimate.textContent?.replace(/\s/g, '')).toContain('62000,35kr')
    fireEvent.change(input, { target: { value: '-2' } })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText('Din uppskattade kostnad')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Välj Timbyrån' }))
    expect(handlers.onAccept).toHaveBeenCalledWith(expect.objectContaining({ price: 800.02, payment_plan: 'hourly' }))
  })

  it('summarizes scope, price per hour and delivery before opening full offers on mobile', () => {
    const handlers = renderComparison([offer('a', 'Timbyrån', { price: 800, description: 'Design och utveckling', payment_plan: 'hourly' }),
      offer('b', 'Studion', { delivery_weeks: null, price: 0 }), offer('c', 'Tredje byrån')])
    const summary = within(screen.getByRole('list', { name: 'Offerter i korthet' }))
    expect(summary.getAllByRole('listitem')).toHaveLength(3)
    expect(summary.getByText('800 kr/tim')).toBeInTheDocument()
    expect(summary.getByText('Design och utveckling')).toBeInTheDocument()
    expect(summary.getByText('Pris saknas')).toBeInTheDocument()
    expect(summary.getByText('Ej angiven')).toBeInTheDocument()
    fireEvent.click(summary.getByRole('button', { name: 'Läs offerten från Studion' }))
    expect(handlers.onShowOffer).toHaveBeenCalledWith('b')
    const toggle = screen.getByRole('button', { name: 'Visa detaljerad jämförelse' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('lets the buyer choose an agency or jump to the full offer', () => {
    const handlers = renderComparison(offers)
    fireEvent.click(screen.getByRole('button', { name: 'Välj Kodverket' }))
    expect(handlers.onAccept).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Läs hela offerten' })[0]!)
    expect(handlers.onShowOffer).toHaveBeenCalledWith('a')
  })

  it.each(['mobile', 'desktop'])('opens the selected price question for the right agency from the %s comparison', layout => {
    const handlers = renderComparison([
      offer('a', 'Timbyrån', { payment_plan: 'hourly', price: 950, description: 'Utveckling' }),
      offer('b', 'Studion', { delivery_weeks: null, description: 'Design' }),
    ])
    const view = layout === 'mobile' ? screen.getByRole('list', { name: 'Offerter i korthet' }) : screen.getByRole('table')
    const comparison = within(view)
    expect(comparison.queryByRole('link', { name: 'Fråga om totalkostnad – Studion' })).not.toBeInTheDocument()
    expect(comparison.getByRole('link', { name: 'Fråga om leveranstid – Studion' })).toHaveAttribute('href', '/dashboard/buyer/chatt?project=p1&user=s-b')
    expect(comparison.queryByRole('link', { name: 'Fråga om leveranstid – Timbyrån' })).not.toBeInTheDocument()

    fireEvent.click(comparison.getByRole('link', { name: 'Fråga om totalkostnad – Timbyrån' }))
    expect(JSON.parse(screen.getByRole('status').textContent!)).toEqual({
      search: '?project=p1&user=s-a',
      state: offerClarificationState('p1', 's-a', 'price'),
    })
    expect(handlers.onAccept).not.toHaveBeenCalled()
  })

  it('stays out of the way with fewer than two open offers or after a decision', () => {
    renderComparison([offers[0]!, { ...offers[1]!, status: 'declined' }])
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    cleanup()
    renderComparison([{ ...offers[0]!, status: 'accepted' }, offers[1]!])
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
