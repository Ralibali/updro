import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import ProjectDetail from './ProjectDetail'

type OfferBinding = { event: string; receive: (payload: { new: { project_id: string } }) => void; active: boolean; subscribed?: (status: string) => void }
const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), readReview: vi.fn(), history: vi.fn(), decide: vi.fn(), bindings: [] as OfferBinding[], removed: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: mocks.from, rpc: mocks.rpc,
  channel: () => {
    const channel = {
      bindings: [] as OfferBinding[],
      on: (_event: string, filter: { event: string }, receive: OfferBinding['receive']) => {
        const binding = { receive, event: filter.event, active: true }
        channel.bindings.push(binding)
        mocks.bindings.push(binding)
        return channel
      },
      subscribe: (subscribed: (status: string) => void) => { channel.bindings.forEach(binding => { binding.subscribed = subscribed }); return channel },
    }
    return channel
  },
  removeChannel: (channel: { bindings: OfferBinding[] }) => { channel.bindings.forEach(binding => { binding.active = false }); mocks.removed(channel) },
} }))
vi.mock('@/lib/offerRevisions', () => ({ loadOfferRevisions: mocks.history, decideOfferVersion: mocks.decide }))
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
  mocks.history.mockResolvedValue([])
  mocks.decide.mockResolvedValue(undefined)
  mocks.readReview.mockResolvedValue({ data: null, error: null })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

it('opens the offer section from a decision link and shows unanswered offers before withdrawn offers', async () => {
  openProject('closed', [{ ...offer, id: 'old', status: 'withdrawn', title: 'Tidigare offert' }, offer], '#offerter')
  const offers = await screen.findByRole('region', { name: 'Inkomna offerter' })
  await waitFor(() => expect(offers).toHaveFocus())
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
  act(() => { mocks.bindings[0]!.receive({ new: { project_id: 'other-project' } }) })
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(mocks.rpc).toHaveBeenCalledTimes(reads)
  act(() => { mocks.bindings[0]!.receive({ new: { project_id: 'test' } }) })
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
  act(() => { mocks.bindings[0]!.subscribed?.('SUBSCRIBED') })
  await act(async () => { await vi.advanceTimersByTimeAsync(250) })
  expect(screen.getByText('Byggförslag')).toBeInTheDocument()
})

it('requires a fresh confirmation after the open offer changes and preserves the reviewed terms meanwhile', async () => {
  openProject('active')
  fireEvent.click(await screen.findByRole('button', { name: 'Acceptera' }))
  const dialog = within(screen.getByRole('dialog'))
  expect(dialog.getByText(/Version 1 från Kodbyrån/)).toBeInTheDocument()
  expect(dialog.getByText('10 000 kr')).toBeInTheDocument()
  const revised = { ...offer, revision: 2, price: 9200.55 }
  mocks.history.mockResolvedValue([{ ...offer, revision: 1 }, revised])
  mocks.rpc.mockResolvedValue({ data: [revised], error: null })
  act(() => { mocks.bindings.find(binding => binding.event === 'UPDATE')!.receive({ new: { project_id: 'test' } }) })
  expect(await dialog.findByRole('alert')).toHaveTextContent('Offerten har ändrats')
  expect(dialog.getByText('10 000 kr')).toBeInTheDocument()
  expect(dialog.queryByRole('button', { name: 'Acceptera offerten' })).not.toBeInTheDocument()
  fireEvent.click(dialog.getByRole('button', { name: 'Granska aktuell offert' }))
  fireEvent.click(screen.getByRole('button', { name: 'Acceptera' }))
  const updated = within(screen.getByRole('dialog'))
  expect(updated.getByText(/Version 2 från Kodbyrån/)).toBeInTheDocument()
  expect(updated.getByText('9 200,55 kr')).toBeInTheDocument()
  fireEvent.click(updated.getByRole('button', { name: 'Acceptera offerten' }))
  await waitFor(() => expect(mocks.decide).toHaveBeenCalledWith('offer', 'accepted', 2))
})

it('refreshes a version conflict missed by realtime and never automatically accepts a replacement', async () => {
  const competing = { ...offer, id: 'competing', profiles: { company_name: 'Andra byrån' } }
  openProject('active', [offer, competing])
  fireEvent.click(await screen.findByRole('button', { name: 'Välj Kodbyrån' }))
  mocks.decide.mockRejectedValueOnce({ code: '40001', message: 'Offerten har ändrats.' })
  const next = { ...offer, revision: 2, title: 'Uppdaterat förslag' }
  mocks.history.mockResolvedValue([{ ...offer, revision: 1 }, next])
  mocks.rpc.mockResolvedValue({ data: [next, competing], error: null })
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Acceptera offerten' }))
  expect(await screen.findByRole('heading', { name: 'Uppdaterat förslag' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(mocks.decide.mock.calls).toEqual([['offer', 'accepted', 1]])
  fireEvent.click(screen.getByRole('button', { name: 'Välj Kodbyrån' }))
  expect(within(screen.getByRole('dialog')).getByText(/Version 2 från Kodbyrån/)).toBeInTheDocument()
  expect(mocks.decide).toHaveBeenCalledTimes(1)
})

it('declines only the version shown on the offer card', async () => {
  const revised = { ...offer, revision: 3 }
  openProject('active', [revised])
  fireEvent.click(await screen.findByRole('button', { name: 'Avböj' }))
  await waitFor(() => expect(mocks.decide).toHaveBeenCalledWith('offer', 'declined', 3))
})

it('shows exactly what changed and lets the buyer read older versions', async () => {
  const first = { ...offer, revision: 1, description: 'Bygg en butik', delivery_weeks: 4 }
  const second = { ...first, revision: 2, title: 'Ny butik och kassa', description: 'Bygg butik och integration', price: 10000.25, payment_plan: 'milestone', delivery_weeks: 5 }
  const third = { ...second, revision: 3, price: 10000.55 }
  openProject('active', [third])
  mocks.history.mockResolvedValue([third, second, first])
  const changes = within(await screen.findByRole('region', { name: 'Ändringar i version 3' }))
  expect(changes.getByText('10 000,25 kr', { selector: 'span' })).toBeInTheDocument()
  expect(changes.getByText('10 000,55 kr', { selector: 'span' })).toBeInTheDocument()
  fireEvent.change(changes.getByRole('combobox', { name: 'Jämför med' }), { target: { value: '1' } })
  for (const value of ['10 000 kr', 'Fast pris', 'Betalning per milstolpe', '4 veckor', '5 veckor', 'Byggförslag', 'Ny butik och kassa', 'Bygg en butik', 'Bygg butik och integration']) {
    expect(changes.getByText(value, { selector: 'span' })).toBeInTheDocument()
  }
  fireEvent.click(changes.getByText('Visa hela version 1'))
  expect(changes.getByText('Bygg en butik', { selector: 'dd' })).toBeVisible()
})

it('opens the revised offer itself from its notification', async () => {
  const updated = { ...offer, id: 'revised', revision: 2, title: 'Ändrad offert' }
  openProject('active', [offer, updated], '#offer-revised')
  await screen.findByRole('heading', { name: 'Ändrad offert' })
  await waitFor(() => expect(document.getElementById('offer-revised')).toHaveFocus())
})
