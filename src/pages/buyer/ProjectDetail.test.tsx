import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ProjectDetail from './ProjectDetail'

type OfferBinding = { receive: (payload: { new: { project_id: string } }) => void; active: boolean; subscribed?: (status: string) => void }
const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), readReview: vi.fn(), bindings: [] as OfferBinding[], removed: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: mocks.from, rpc: mocks.rpc,
  channel: () => {
    const channel = {
      binding: null as OfferBinding | null,
      on: (_event: string, _filter: unknown, receive: OfferBinding['receive']) => {
        channel.binding = { receive, active: true }
        mocks.bindings.push(channel.binding)
        return channel
      },
      subscribe: (subscribed: (status: string) => void) => { if (channel.binding) channel.binding.subscribed = subscribed; return channel },
    }
    return channel
  },
  removeChannel: (channel: { binding: OfferBinding | null }) => { if (channel.binding) channel.binding.active = false; mocks.removed(channel) },
} }))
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
  mocks.bindings = []
  mocks.readReview.mockResolvedValue({ data: null, error: null })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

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

it('offers relevant questions on a single pending offer and keeps the free chat open separately', async () => {
  openProject('active', [{ ...offer, payment_plan: 'hourly' }])
  const region = within(await screen.findByRole('region', { name: 'Inkomna offerter' }))
  expect(region.queryByRole('table')).not.toBeInTheDocument()
  for (const name of ['Fråga om totalkostnad – Kodbyrån', 'Fråga om leveranstid – Kodbyrån', 'Fråga vad som ingår – Kodbyrån', 'Chatta med byrån']) {
    expect(region.getByRole('link', { name })).toHaveAttribute('href', '/dashboard/buyer/chatt?project=test&user=agency')
  }
})

it('only suggests offer questions while a decision is pending', async () => {
  openProject('closed', [{ ...offer, status: 'accepted', payment_plan: 'hourly' }])
  const region = within(await screen.findByRole('region', { name: 'Inkomna offerter' }))
  expect(region.queryByRole('link', { name: /^Fråga/ })).not.toBeInTheDocument()
  expect(region.getByRole('link', { name: 'Chatta med byrån' })).toBeInTheDocument()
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

it('shows a newly submitted offer on the already open project and retains its question link', async () => {
  openProject('active', [])
  await screen.findByText('Uppdraget är öppet. Här visas de offerter som byråerna skickar.')
  const reads = mocks.rpc.mock.calls.length
  mocks.rpc.mockResolvedValue({ data: [offer], error: null })
  vi.useFakeTimers()
  act(() => {
    for (const binding of mocks.bindings) binding.receive({ new: { project_id: 'test' } })
  })
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(mocks.rpc).toHaveBeenCalledTimes(reads + 1)
  expect(screen.getByText('Byggförslag')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Chatta med byrån' })).toHaveAttribute('href', '/dashboard/buyer/chatt?project=test&user=agency')
})

it('ignores another project and cancels a queued offer refresh after leaving the page', async () => {
  const view = openProject('active', [])
  await screen.findByRole('region', { name: 'Inkomna offerter' })
  const reads = mocks.rpc.mock.calls.length
  vi.useFakeTimers()
  act(() => { mocks.bindings[0].receive({ new: { project_id: 'other-project' } }) })
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(mocks.rpc).toHaveBeenCalledTimes(reads)
  act(() => { mocks.bindings[0].receive({ new: { project_id: 'test' } }) })
  view.unmount()
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(mocks.rpc).toHaveBeenCalledTimes(reads)
  expect(mocks.removed).toHaveBeenCalledTimes(1)
})

it('fetches an offer missed while realtime was disconnected', async () => {
  openProject('active', [])
  await screen.findByRole('region', { name: 'Inkomna offerter' })
  mocks.rpc.mockResolvedValue({ data: [offer], error: null })
  vi.useFakeTimers()
  act(() => { mocks.bindings[0].subscribed?.('SUBSCRIBED') })
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(screen.getByText('Byggförslag')).toBeInTheDocument()
})
