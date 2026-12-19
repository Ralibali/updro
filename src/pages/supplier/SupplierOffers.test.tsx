import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Link, MemoryRouter } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SupplierOffers from './SupplierOffers'
import { buildDefaultAgreementContent } from '@/lib/agreements'

type Binding = { receive: (payload: { new: { supplier_id: string; id: string; status: string } }) => void }
type TestChannel = { active: boolean; bindings: Binding[]; subscribed?: ((status: string) => void) | undefined }
const mocks = vi.hoisted(() => ({
  revise: vi.fn(), offers: vi.fn(), followUps: vi.fn(), agreement: vi.fn(), removed: vi.fn(), user: { id: 'agency' }, channels: [] as TestChannel[],
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user }) }))
vi.mock('@/lib/offerRevisions', async importActual => ({
  ...await importActual<typeof import('@/lib/offerRevisions')>(), reviseOffer: mocks.revise,
}))
vi.mock('@/lib/agreementActions', () => ({ getProjectAgreement: mocks.agreement, updateProjectAgreement: vi.fn() }))
vi.mock('@/components/portal/StartPortalButton', () => ({ default: () => <button>Starta kundportal</button> }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: (table: string) => {
    let supplierId = ''
    const query = {
      select: () => query,
      eq: (_column: string, value: string) => { supplierId = value; return query },
      order: () => mocks.offers(supplierId),
      then: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => mocks.followUps(supplierId).then(resolve, reject),
    }
    if (table !== 'offers' && table !== 'supplier_offer_followups') throw new Error('Unexpected query: ' + table)
    return query
  },
  channel: () => {
    const channel = {
      active: true, bindings: [] as Binding[], subscribed: undefined as TestChannel['subscribed'],
      on: (_event: string, _filter: unknown, receive: Binding['receive']) => { channel.bindings.push({ receive }); return channel },
      subscribe: (subscribed: TestChannel['subscribed']) => { channel.subscribed = subscribed; return channel },
    }
    mocks.channels.push(channel)
    return channel
  },
  removeChannel: (channel: TestChannel) => { channel.active = false; mocks.removed(channel) },
} }))

const offer = {
  id: 'offer-1', supplier_id: 'agency', project_id: 'project', title: 'Ett genomarbetat förslag', description: 'Design och utveckling.',
  status: 'pending', revision: 1, delivery_weeks: 4, price: 25000, payment_plan: 'fixed', created_at: '2026-12-05T12:00:00Z', attachment_url: null,
  projects: { title: 'Ny webbplats', category: 'webbutveckling', city: 'Stockholm', buyer_id: 'buyer' },
}
const followUp = { offer_id: offer.id, supplier_id: 'agency', next_action: 'Boka möte', follow_up_at: null, private_note: null, created_at: '2026-12-05T12:00:00Z', updated_at: '2026-12-05T12:00:00Z' }
const response = (status = 'pending') => ({ data: [{ ...offer, status }], error: null })
const agreementContext = { buyerName: 'Kunden', supplierName: 'Byrån', projectTitle: 'Ny webbplats', buyerId: 'buyer', supplierId: 'agency' }
const agreement = (revision: number) => ({
  id: 'agreement', revision,
  content: {
    ...buildDefaultAgreementContent({ title: 'Ny webbplats' }, offer, 'Kunden', 'Byrån', new Date('2026-12-05T12:00:00Z')),
    scope: `Omfattning version ${revision}`, buyer_confirmed_at: '2026-12-05T12:00:00Z',
  },
})
const page = () => <MemoryRouter initialEntries={['/dashboard/supplier/offerter']}>
  <Link to="/dashboard/supplier/offerter">Öppna beslutsnotis</Link>
  <Link to="/dashboard/supplier/offerter#offer-offer-1">Öppna avtalsnotis</Link><SupplierOffers />
</MemoryRouter>

beforeEach(() => {
  vi.clearAllMocks()
  mocks.user = { id: 'agency' }
  mocks.channels = []
  mocks.revise.mockReset().mockResolvedValue(2)
  mocks.offers.mockReset().mockResolvedValue(response())
  mocks.followUps.mockReset().mockImplementation(async () => ({ data: [{ ...followUp }], error: null }))
  mocks.agreement.mockReset().mockResolvedValue({ context: agreementContext, agreement: null })
})
afterEach(() => { cleanup(); vi.useRealTimers() })

function receiveDecision(status = 'accepted', supplierId = 'agency') {
  for (const channel of mocks.channels.filter(item => item.active)) {
    for (const binding of channel.bindings) binding.receive({ new: { id: offer.id, supplier_id: supplierId, status } })
  }
}
const flushUpdates = () => act(async () => { await vi.advanceTimersByTimeAsync(250) })

describe('supplier offer decisions', () => {
  it('shows an incoming acceptance without navigation and preserves an unsaved private sales plan', async () => {
    const view = render(page())
    expect(await screen.findByText('Inväntar beslut')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Privat säljplan'))
    fireEvent.change(screen.getByLabelText('Nästa åtgärd'), { target: { value: 'Mitt osparade nästa steg' } })
    const reads = mocks.offers.mock.calls.length
    mocks.user = { id: 'agency' }
    view.rerender(page())
    expect(mocks.offers).toHaveBeenCalledTimes(reads)
    mocks.offers.mockResolvedValue(response('accepted'))
    vi.useFakeTimers()
    act(() => { receiveDecision(); receiveDecision() })
    await flushUpdates()
    expect(mocks.offers).toHaveBeenCalledTimes(reads + 1)
    expect(screen.getByText('Accepterad')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Samarbetsavtal' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nästa åtgärd')).toHaveValue('Mitt osparade nästa steg')
    expect(screen.getByRole('link', { name: 'Chatta med beställaren' })).toHaveAttribute('href', '/dashboard/supplier/chatt?project=project&user=buyer')
  })

  it('refreshes a decision notice that links to the already open page', async () => {
    render(page())
    await screen.findByText('Inväntar beslut')
    mocks.offers.mockResolvedValue(response('declined'))
    fireEvent.click(screen.getByRole('link', { name: 'Öppna beslutsnotis' }))
    const lost = await screen.findByRole('tab', { name: 'Ej vunna (1)' })
    expect(screen.queryByText('Inväntar beslut')).not.toBeInTheDocument()
    fireEvent.mouseDown(lost, { button: 0, ctrlKey: false })
    expect(await screen.findByText('Avböjd')).toBeInTheDocument()
  })

  it('keeps the newest server response when an earlier page refresh finishes late', async () => {
    let finish!: (value: ReturnType<typeof response>) => void
    mocks.offers.mockResolvedValueOnce(response()).mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
      .mockResolvedValue(response('accepted'))
    render(page())
    await screen.findByText('Inväntar beslut')
    fireEvent.click(screen.getByRole('link', { name: 'Öppna beslutsnotis' }))
    await waitFor(() => expect(mocks.offers).toHaveBeenCalledTimes(2))
    vi.useFakeTimers()
    act(() => receiveDecision())
    await flushUpdates()
    expect(screen.getByText('Accepterad')).toBeInTheDocument()
    await act(async () => finish(response()))
    expect(screen.getByText('Accepterad')).toBeInTheDocument()
    expect(screen.queryByText('Inväntar beslut')).not.toBeInTheDocument()
  })

  it('keeps the last known offer on refresh failure and retries without losing the form', async () => {
    render(page())
    await screen.findByText('Inväntar beslut')
    fireEvent.click(screen.getByText('Privat säljplan'))
    fireEvent.change(screen.getByLabelText('Nästa åtgärd'), { target: { value: 'Pågående anteckning' } })
    mocks.offers.mockRejectedValueOnce(new TypeError('Offline'))
    fireEvent.click(screen.getByRole('link', { name: 'Öppna beslutsnotis' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Visar senast hämtade uppgifter')
    expect(screen.getByText('Inväntar beslut')).toBeInTheDocument()
    expect(screen.getByLabelText('Nästa åtgärd')).toHaveValue('Pågående anteckning')
    mocks.offers.mockResolvedValue(response('accepted'))
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    expect(await screen.findByText('Accepterad')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('ignores another supplier and cleans up queued updates when the page unmounts', async () => {
    const view = render(page())
    await screen.findByText('Inväntar beslut')
    const reads = mocks.offers.mock.calls.length
    vi.useFakeTimers()
    act(() => receiveDecision('accepted', 'someone-else'))
    await flushUpdates()
    expect(mocks.offers).toHaveBeenCalledTimes(reads)
    act(() => receiveDecision())
    view.unmount()
    await flushUpdates()
    expect(mocks.offers).toHaveBeenCalledTimes(reads)
    expect(mocks.removed).toHaveBeenCalledTimes(1)
  })

  it('reloads a new agreement version from a same-page notice without clearing the private sales draft', async () => {
    mocks.offers.mockResolvedValue(response('accepted'))
    mocks.agreement.mockResolvedValue({ context: agreementContext, agreement: agreement(2) })
    render(page())
    await screen.findByText('Omfattning version 2')
    fireEvent.click(screen.getByRole('checkbox'))
    expect(screen.getByRole('button', { name: 'Bekräfta samarbetsavtalet' })).toBeEnabled()
    fireEvent.click(screen.getByText('Privat säljplan'))
    fireEvent.change(screen.getByLabelText('Nästa åtgärd'), { target: { value: 'Mitt pågående interna utkast' } })
    const reads = mocks.agreement.mock.calls.length
    vi.useFakeTimers()
    act(() => receiveDecision())
    await flushUpdates()
    expect(mocks.agreement).toHaveBeenCalledTimes(reads)
    vi.useRealTimers()
    mocks.agreement.mockResolvedValue({ context: agreementContext, agreement: agreement(3) })
    fireEvent.click(screen.getByRole('link', { name: 'Öppna avtalsnotis' }))
    expect(await screen.findByText('Omfattning version 3')).toBeInTheDocument()
    expect(mocks.agreement).toHaveBeenCalledTimes(reads + 1)
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(screen.getByRole('button', { name: 'Bekräfta samarbetsavtalet' })).toBeDisabled()
    expect(screen.getByLabelText('Nästa åtgärd')).toHaveValue('Mitt pågående interna utkast')
  })

  it('fetches decisions missed while realtime was disconnected', async () => {
    render(page())
    await screen.findByText('Inväntar beslut')
    mocks.offers.mockResolvedValue(response('accepted'))
    vi.useFakeTimers()
    act(() => { mocks.channels[0]!.subscribed?.('SUBSCRIBED') })
    await flushUpdates()
    expect(screen.getByText('Accepterad')).toBeInTheDocument()
  })
})


describe('supplier offer revisions', () => {
  it('reviews the changed terms, retains the attachment and reads the published version without realtime', async () => {
    mocks.offers.mockResolvedValueOnce({ data: [{ ...offer, attachment_url: 'offer-attachments/brief.pdf' }], error: null })
    render(page())
    fireEvent.click(await screen.findByRole('button', { name: 'Revidera offert' }))
    const dialog = within(screen.getByRole('dialog'))
    expect(dialog.getByLabelText('Titel')).toHaveValue(offer.title)
    expect(dialog.getByLabelText('Omfattning')).toHaveValue(offer.description)
    expect(dialog.getByLabelText('Leveranstid (veckor)')).toHaveValue(4)
    expect(dialog.getByRole('button', { name: 'Granska ändringar' })).toBeDisabled()
    fireEvent.change(dialog.getByLabelText('Titel'), { target: { value: 'Ny projektplan' } })
    fireEvent.change(dialog.getByLabelText('Omfattning'), { target: { value: 'Design och utveckling i två etapper.' } })
    fireEvent.change(dialog.getByLabelText('Betalningsmodell'), { target: { value: 'hourly' } })
    fireEvent.change(dialog.getByLabelText('Timpris (kr exkl. moms)'), { target: { value: '900.25' } })
    fireEvent.change(dialog.getByLabelText('Leveranstid (veckor)'), { target: { value: '' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Granska ändringar' }))
    expect(dialog.getByRole('heading', { name: 'Granska version 2' })).toBeInTheDocument()
    expect(dialog.getByText(offer.title)).toBeInTheDocument()
    expect(dialog.getByText('Ny projektplan')).toBeInTheDocument()
    expect(dialog.getByText(/900,25.*kr\/timme/)).toBeInTheDocument()
    expect(dialog.getByText('Ej angiven')).toBeInTheDocument()
    expect(dialog.getByText(/offertbilaga följer med/)).toBeInTheDocument()
    expect(mocks.revise).not.toHaveBeenCalled()
    const reads = mocks.offers.mock.calls.length
    mocks.offers.mockResolvedValue({ data: [{ ...offer, revision: 2, title: 'Ny projektplan', price: 900.25, payment_plan: 'hourly' }], error: null })
    fireEvent.click(dialog.getByRole('button', { name: 'Skicka version 2' }))
    expect(mocks.revise).toHaveBeenCalledWith({ offerId: offer.id, expectedRevision: 1, title: 'Ny projektplan',
      description: 'Design och utveckling i två etapper.', price: 900.25, paymentPlan: 'hourly', deliveryWeeks: null })
    expect(await screen.findByRole('heading', { name: 'Ny projektplan' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Version 2')
    expect(mocks.offers.mock.calls.length).toBeGreaterThan(reads)
  })

  it('preserves edits after a stale write and requires a new comparison against the latest terms', async () => {
    render(page())
    fireEvent.click(await screen.findByRole('button', { name: 'Revidera offert' }))
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByLabelText('Totalpris (kr exkl. moms)'), { target: { value: '20000' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Granska ändringar' }))
    mocks.revise.mockRejectedValueOnce({ code: '40001' }).mockResolvedValueOnce(3)
    const latest = { ...offer, revision: 2, title: 'Ändrad i en annan flik', price: 22000 }
    mocks.offers.mockResolvedValue({ data: [latest], error: null })
    fireEvent.click(dialog.getByRole('button', { name: 'Skicka version 2' }))
    expect(await dialog.findByRole('button', { name: 'Utgå från version 2' })).toBeInTheDocument()
    expect(dialog.getByRole('button', { name: 'Skicka version 2' })).toBeDisabled()
    expect(mocks.revise.mock.calls[0]![0].expectedRevision).toBe(1)
    fireEvent.click(dialog.getByRole('button', { name: 'Utgå från version 2' }))
    expect(dialog.getByLabelText('Titel')).toHaveValue(latest.title)
    expect(dialog.getByLabelText('Totalpris (kr exkl. moms)')).toHaveValue(20000)
    fireEvent.click(dialog.getByRole('button', { name: 'Granska ändringar' }))
    expect(dialog.getByText(/22\s000/)).toBeInTheDocument()
    expect(mocks.revise).toHaveBeenCalledTimes(1)
    fireEvent.click(dialog.getByRole('button', { name: 'Skicka version 3' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(mocks.revise).toHaveBeenLastCalledWith(expect.objectContaining({ expectedRevision: 2, title: latest.title, price: 20000 }))
  })

  it('blocks another send when a conflict is known but the latest version cannot yet be loaded', async () => {
    render(page())
    fireEvent.click(await screen.findByRole('button', { name: 'Revidera offert' }))
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByLabelText('Titel'), { target: { value: 'Mitt osparade förslag' } })
    fireEvent.click(dialog.getByRole('button', { name: 'Granska ändringar' }))
    mocks.revise.mockRejectedValueOnce({ code: '40001' })
    mocks.offers.mockRejectedValueOnce(new TypeError('Offline'))
    fireEvent.click(dialog.getByRole('button', { name: 'Skicka version 2' }))
    const retry = await dialog.findByRole('button', { name: 'Hämta aktuell version' })
    await waitFor(() => expect(retry).toBeEnabled())
    expect(dialog.getByRole('button', { name: 'Skicka version 2' })).toBeDisabled()
    mocks.offers.mockResolvedValue({ data: [{ ...offer, revision: 2 }], error: null })
    fireEvent.click(retry)
    fireEvent.click(await dialog.findByRole('button', { name: 'Utgå från version 2' }))
    expect(dialog.getByLabelText('Titel')).toHaveValue('Mitt osparade förslag')
    expect(mocks.revise).toHaveBeenCalledTimes(1)
  })

  it('keeps a draft readable while a decision closes its offer', async () => {
    render(page())
    fireEvent.click(await screen.findByRole('button', { name: 'Revidera offert' }))
    const dialog = within(screen.getByRole('dialog'))
    fireEvent.change(dialog.getByLabelText('Omfattning'), { target: { value: 'Min redigerade offert som ska finnas kvar.' } })
    mocks.offers.mockResolvedValue(response('declined'))
    vi.useFakeTimers()
    act(() => receiveDecision('declined'))
    await flushUpdates()
    expect(dialog.getByRole('alert')).toHaveTextContent('Offerten går inte längre att revidera')
    expect(dialog.getByLabelText('Omfattning')).toHaveValue('Min redigerade offert som ska finnas kvar.')
    expect(dialog.getByRole('button', { name: 'Granska ändringar' })).toBeDisabled()
    expect(mocks.revise).not.toHaveBeenCalled()
  })

  it('only exposes the edit action on an owned pending offer', async () => {
    mocks.offers.mockResolvedValue({ data: [{ ...offer, supplier_id: 'annan' }, { ...offer, id: 'won', status: 'accepted' }], error: null })
    render(page())
    await screen.findByText('Inväntar beslut')
    expect(screen.queryByRole('button', { name: 'Revidera offert' })).not.toBeInTheDocument()
  })
})
