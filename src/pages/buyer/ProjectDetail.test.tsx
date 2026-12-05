import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ProjectDetail from './ProjectDetail'

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), readReview: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from, rpc: mocks.rpc } }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'buyer' } }) }))
vi.mock('@/components/agreements/AgreementPanel', () => ({ default: () => <p>Avtalsinnehåll</p> }))
vi.mock('@/components/buyer/ProjectOutcomeCard', () => ({ default: () => null }))

const now = new Date().toISOString()
const offer = { id: 'offer', project_id: 'test', supplier_id: 'agency', profiles: { company_name: 'Kodbyrån' }, created_at: now, status: 'pending', title: 'Byggförslag', price: 10000, payment_plan: 'fixed' }

function openProject(status: string, offers = [offer], hash = '') {
  const project = { id: 'test', title: 'Ny butik', category: 'ehandel', status, created_at: now }
  mocks.from.mockImplementation(table => {
    const query = {
      select: () => query,
      eq: () => query,
      single: async () => ({ data: project, error: null }),
      maybeSingle: mocks.readReview,
    }
    if (table !== 'projects' && table !== 'reviews') throw new Error('Unexpected query: ' + table)
    return query
  })
  mocks.rpc.mockResolvedValue({ data: offers, error: null })
  return render(<MemoryRouter initialEntries={['/dashboard/buyer/uppdrag/test' + hash]}><Routes>
    <Route path="/dashboard/buyer/uppdrag/:id" element={<ProjectDetail />} />
  </Routes></MemoryRouter>)
}
beforeEach(() => {
  vi.clearAllMocks()
  mocks.readReview.mockResolvedValue({ data: null, error: null })
})
afterEach(cleanup)

it('opens the offer section from a decision link and shows unanswered offers before withdrawn offers', async () => {
  openProject('closed', [{ ...offer, id: 'old', status: 'withdrawn', title: 'Tidigare offert' }, offer], '#offerter')
  const offers = await screen.findByRole('region', { name: 'Inkomna offerter' })
  expect(offers).toHaveFocus()
  const names = within(offers).getAllByRole('heading', { level: 4 }).map(heading => heading.textContent)
  expect(names).toEqual(['Byggförslag', 'Tidigare offert'])
  expect(within(offers).getByText('Återkallad')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Läs offerten' }))
  expect(offers).toHaveFocus()
})

it('points the accepted project to its agreement', async () => {
  openProject('closed', [{ ...offer, status: 'accepted' }])
  fireEvent.click(await screen.findByRole('button', { name: 'Granska avtalet' }))
  expect(screen.getByRole('group', { name: 'Avtal med vald byrå' })).toHaveFocus()
})

it('leads a completed project to the existing review and recovers a failed read', async () => {
  mocks.readReview.mockResolvedValueOnce({ data: null, error: { message: 'offline' } })
    .mockResolvedValueOnce({ data: { rating: 5, comment: 'Bra samarbete' }, error: null })
  openProject('completed', [{ ...offer, status: 'accepted' }])
  fireEvent.click(await screen.findByRole('button', { name: 'Till omdömet' }))
  const review = screen.getByRole('group', { name: 'Omdöme om vald byrå' })
  expect(review).toHaveFocus()
  fireEvent.click(await within(review).findByRole('button', { name: 'Försök igen' }))
  expect(await within(review).findByText('”Bra samarbete”')).toBeInTheDocument()
  expect(within(review).queryByRole('button', { name: 'Publicera omdöme' })).not.toBeInTheDocument()
})

it('shows a closed project without offers without inviting the buyer to wait', async () => {
  openProject('closed', [])
  expect(await screen.findByText('Det finns inga offerter för det här uppdraget.')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Läs offerten|Granska avtalet|Till omdömet/ })).not.toBeInTheDocument()
})
