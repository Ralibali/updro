import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import ProjectUnlock from './ProjectUnlock'
import { readOfferDraft } from '@/lib/offerDrafts'

const mocks = vi.hoisted(() => ({
  from: vi.fn(), unlock: vi.fn(), contact: vi.fn(), submit: vi.fn(), success: vi.fn(), error: vi.fn(),
  slots: vi.fn(), user: { id: 'supplier' }, refresh: vi.fn(), existing: false, unlocked: false,
  attachment: vi.fn(),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user, supplierProfile: { lead_credits: 3 }, refreshProfile: mocks.refresh, hasActiveSubscription: false }) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }))
vi.mock('@/lib/marketplaceActions', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/marketplaceActions')>()),
  getProjectSlotSummaries: mocks.slots,
  getUnlockedProjectContact: mocks.contact, unlockProject: mocks.unlock, submitProjectOffer: mocks.submit,
  OFFER_ATTACHMENT_ACCEPT: '.pdf', OFFER_ATTACHMENT_BUCKET: 'offer-attachments',
  uploadOfferAttachment: vi.fn(), validateOfferAttachment: mocks.attachment,
}))
vi.mock('@/lib/analytics', () => ({ trackLeadViewed: vi.fn(), trackLeadUnlocked: vi.fn(), trackLeadUnlockStarted: vi.fn(), trackOfferSubmitted: vi.fn(), trackFirstOfferReceived: vi.fn() }))
vi.mock('@/components/supplier/LeadRefundDialog', () => ({ default: () => null }))
vi.mock('sonner', () => ({ toast: { success: mocks.success, error: mocks.error, info: vi.fn() } }))

const page = () => <MemoryRouter initialEntries={['/uppdrag/project']}><Routes><Route path="/uppdrag/:id" element={<ProjectUnlock />} /></Routes></MemoryRouter>
const renderPage = () => render(page())
beforeEach(() => {
  vi.clearAllMocks()
  localStorage.clear()
  mocks.existing = false
  mocks.unlocked = false
  mocks.user = { id: 'supplier' }
  mocks.attachment.mockReturnValue({ ok: true, extension: 'pdf', contentType: 'application/pdf' })
  mocks.refresh.mockResolvedValue(undefined)
  mocks.slots.mockResolvedValue(null)
  mocks.from.mockImplementation((table: string) => {
    const chain: Record<string, any> = {}
    const result = () => Promise.resolve({ data: table === 'projects' ? {
      id: 'project', title: 'Testuppdrag', description: 'Beskrivning av ett syntetiskt testuppdrag.', category: 'Webbutveckling', status: 'active', offer_count: 0, max_offers: 3, created_at: '2026-09-07T12:00:00Z',
    } : table === 'unlocked_leads' ? mocks.unlocked ? { id: 'unlock' } : null : mocks.existing ? { id: 'offer' } : null, error: null })
    chain["select"] = chain["eq"] = () => chain
    chain["single"] = chain["maybeSingle"] = result
    return chain
  })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('supplier offer flow', () => {
  it('adds the agency’s own scope to the saved draft without replacing existing terms', async () => {
    mocks.unlocked = true
    renderPage()
    const description = await screen.findByLabelText('Beskrivning *')
    fireEvent.change(description, { target: { value: 'Vi levererar i två etapper.' } })
    fireEvent.click(screen.getByRole('button', { name: 'Använd offertmall' }))
    const apply = screen.getByRole('button', { name: 'Lägg till i beskrivningen' })
    expect(apply).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Det här ingår'), { target: { value: 'Fem färdiga sidor.' } })
    fireEvent.change(screen.getByLabelText('Det här ingår inte (valfritt)'), { target: { value: 'Löpande drift.' } })
    fireEvent.click(apply)
    const expected = 'Vi levererar i två etapper.\n\nDet här ingår\nFem färdiga sidor.\n\nDet här ingår inte\nLöpande drift.'
    expect(description).toHaveValue(expected)
    expect(readOfferDraft('supplier', 'project')?.description).toBe(expected)
    expect(screen.getByLabelText('Offert-titel *')).toHaveValue('Offert: Testuppdrag')
    expect(mocks.submit).not.toHaveBeenCalled()
  })

  it('preserves the original text when additions exceed the description limit', async () => {
    mocks.unlocked = true
    renderPage()
    const description = await screen.findByLabelText('Beskrivning *')
    const original = 'a'.repeat(19995)
    fireEvent.change(description, { target: { value: original } })
    fireEvent.click(screen.getByRole('button', { name: 'Använd offertmall' }))
    fireEvent.change(screen.getByLabelText('Det här ingår'), { target: { value: 'En extra leverans.' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Korta texten')
    expect(screen.getByRole('button', { name: 'Lägg till i beskrivningen' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka till offerten' }))
    expect(description).toHaveValue(original)
    expect(readOfferDraft('supplier', 'project')?.description).toBe(original)
  })

  it('keeps the selected attachment and unsent form when the same account refreshes its session', async () => {
    mocks.unlocked = true
    const mounted = renderPage()
    fireEvent.change(await screen.findByLabelText('Offert-titel *'), { target: { value: 'Pågående offert' } })
    fireEvent.change(screen.getByLabelText('Beskrivning *'), { target: { value: 'Ett utkast som ska överleva en ny sessionstoken.' } })
    const file = new File(['synthetic'], 'offertutkast.pdf', { type: 'application/pdf' })
    fireEvent.change(document.getElementById('offer-attachment')!, { target: { files: [file] } })
    expect(screen.getByText('offertutkast.pdf')).toBeInTheDocument()
    const queriesBefore = mocks.from.mock.calls.length
    mocks.user = { id: 'supplier' }
    mounted.rerender(page())
    expect(screen.getByLabelText('Offert-titel *')).toHaveValue('Pågående offert')
    expect(screen.getByText('offertutkast.pdf')).toBeInTheDocument()
    expect(mocks.from).toHaveBeenCalledTimes(queriesBefore)

    mocks.user = { id: 'different-supplier' }
    mounted.rerender(page())
    expect(await screen.findByLabelText('Offert-titel *')).toHaveValue('')
    expect(screen.queryByText('offertutkast.pdf')).not.toBeInTheDocument()
    expect(readOfferDraft('supplier', 'project')?.title).toBe('Pågående offert')
  })

  it('restores an account draft and submits only after the preview is confirmed', async () => {
    mocks.unlocked = true
    mocks.contact.mockResolvedValue({ full_name: 'Testkund' })
    mocks.submit.mockResolvedValue({})
    const first = renderPage()
    fireEvent.change(await screen.findByLabelText('Offert-titel *'), { target: { value: 'Mitt förslag' } })
    fireEvent.change(screen.getByLabelText('Beskrivning *'), { target: { value: 'Fem sidor med mobilanpassning och överlämning.' } })
    fireEvent.change(screen.getByLabelText('Totalpris (kr) *'), { target: { value: '24000' } })
    expect(readOfferDraft('supplier', 'project')?.price).toBe('24000')
    expect(mocks.submit).not.toHaveBeenCalled()
    first.unmount(); renderPage()
    expect(await screen.findByLabelText('Offert-titel *')).toHaveValue('Mitt förslag')
    fireEvent.click(screen.getByRole('button', { name: 'Granska offert →' }))
    expect(await screen.findByRole('dialog')).toHaveTextContent('24 000 kr')
    expect(mocks.submit).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Fortsätt redigera' }))
    expect(screen.getByLabelText('Beskrivning *')).toHaveValue('Fem sidor med mobilanpassning och överlämning.')
    fireEvent.click(screen.getByRole('button', { name: 'Granska offert →' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skicka offert' }))
    await waitFor(() => expect(mocks.submit).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(readOfferDraft('supplier', 'project')).toBeNull())
  })
  it('autosaves a price-only draft and clears it when the field is emptied', async () => {
    mocks.unlocked = true
    renderPage()
    const price = await screen.findByLabelText('Totalpris (kr) *')
    fireEvent.change(price, { target: { value: '500' } })
    expect(readOfferDraft('supplier', 'project')?.price).toBe('500')
    expect(readOfferDraft('another-supplier', 'project')).toBeNull()
    fireEvent.change(price, { target: { value: '' } })
    expect(readOfferDraft('supplier', 'project')).toBeNull()
  })
  it('keeps a successful unlock even if loading the contact details fails', async () => {
    mocks.unlock.mockResolvedValue({ already_unlocked: false, credits_left: 2 })
    mocks.contact.mockRejectedValue(new Error('Network failed'))
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Lås upp \(/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bekräfta' }))
    await waitFor(() => expect(mocks.success).toHaveBeenCalledWith('Uppdraget är upplåst.'))
    expect(await screen.findByText('Uppdraget är upplåst, men kontaktuppgifterna kunde inte läsas.')).toBeInTheDocument()
    expect(mocks.error).not.toHaveBeenCalled()
    mocks.contact.mockResolvedValue({ full_name: 'Testkund', company_name: 'Test AB', email: 'qa@example.invalid', phone: null })
    fireEvent.click(screen.getByRole('button', { name: 'Hämta kontaktuppgifterna igen' }))
    expect(await screen.findByText('qa@example.invalid')).toBeInTheDocument()
    expect(mocks.unlock).toHaveBeenCalledTimes(1)
  })
  it('does not offer a paid unlock when every slot is reserved by other agencies', async () => {
    mocks.slots.mockResolvedValue(new Map([['project', { maxOffers: 3, offerCount: 1, slotsTaken: 3, myReservedUntil: null }]]))
    renderPage()
    expect(await screen.findByText(/Alla offertplatser är reserverade av andra byråer just nu/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Lås upp \(/ })).not.toBeInTheDocument()
    expect(mocks.unlock).not.toHaveBeenCalled()
  })
  it('shows how long the unlocked agency keeps its slot and lets it ask the buyer', async () => {
    mocks.unlocked = true
    mocks.contact.mockResolvedValue({ full_name: 'Testkund', company_name: null, email: null, phone: null })
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-06T12:00:00Z'))
    mocks.slots.mockResolvedValue(new Map([['project', { maxOffers: 3, offerCount: 2, slotsTaken: 3, myReservedUntil: '2026-11-07T12:00:00Z' }]]))
    mocks.from.mockImplementation((table: string) => {
      const chain: Record<string, any> = {}
      const result = () => Promise.resolve({ data: table === 'projects' ? {
        id: 'project', buyer_id: 'buyer', title: 'Testuppdrag', description: 'Beskrivning av ett syntetiskt testuppdrag.', category: 'Webbutveckling', status: 'active', offer_count: 2, max_offers: 3, created_at: '2026-09-07T12:00:00Z',
      } : table === 'unlocked_leads' ? { id: 'unlock' } : null, error: null })
      chain["select"] = chain["eq"] = () => chain
      chain["single"] = chain["maybeSingle"] = result
      return chain
    })
    renderPage()
    expect(await screen.findByText(/Er offertplats är reserverad till 7 november kl. 13:00/)).toBeInTheDocument()
    expect(screen.getByLabelText('Offert-titel *')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ställ en fråga till beställaren' })).toHaveAttribute('href', '/dashboard/supplier/chatt?project=project&user=buyer')
  })
  it('explains a refused unlock without charging', async () => {
    mocks.unlock.mockRejectedValue(new Error('Alla offertplatser är reserverade av andra byråer just nu.'))
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /Lås upp \(/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Bekräfta' }))
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Alla offertplatser är reserverade av andra byråer just nu. Ingen kredit drogs.'))
  })
  it('shows the next step instead of a duplicate offer form', async () => {
    mocks.existing = true
    mocks.unlocked = true
    mocks.contact.mockResolvedValue({ full_name: 'Testkund', company_name: null, email: null, phone: null })
    renderPage()
    expect(await screen.findByText('Din offert är redan skickad')).toBeInTheDocument()
    expect(screen.queryByLabelText('Offert-titel *')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Öppna Mina offerter' })).toHaveAttribute('href', '/dashboard/supplier/offerter')
  })
})
