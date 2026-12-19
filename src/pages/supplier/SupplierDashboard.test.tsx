import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from '@/test/router'
import { emptyOfferForm, saveOfferDraft } from '@/lib/offerDrafts'
import SupplierDashboard from './SupplierDashboard'

const mocks = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), categories: ['Webbutveckling'] }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    user: { id: 'supplier' },
    profile: { company_name: 'Testbyrån' },
    supplierProfile: { categories: mocks.categories, lead_credits: 3 },
    hasActiveSubscription: false,
  }),
}))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from, rpc: mocks.rpc } }))
vi.mock('@/components/TrialBanner', () => ({ default: () => <p>Provperiod aktiv</p> }))
vi.mock('@/components/supplier/SupplierNotificationsList', () => ({ default: () => null }))
vi.mock('@/components/shared/PushNotificationCard', () => ({ default: () => null }))
vi.mock('@/components/supplier/ActivationChecklist', () => ({ default: () => null }))

const project = { id: 'new', title: 'Ny webbplats', description: 'Beskrivning', category: 'Webbutveckling', budget_range: 'unknown', city: 'Malmö', status: 'active', offer_count: 0, max_offers: 3, created_at: '2026-10-01T12:00:00Z', buyer_id: 'buyer' }
const rows: Record<string, unknown[]> = {
  projects: [
    project,
    { ...project, id: 'answered', title: 'Redan besvarat uppdrag' },
    { ...project, id: 'unlocked', title: 'Upplåst uppdrag' },
  ],
  offers: [{ status: 'pending', project_id: 'answered' }],
  unlocked_leads: [{ project_id: 'answered' }, { project_id: 'unlocked' }],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.categories = ['Webbutveckling']
  mocks.rpc.mockResolvedValue({ data: null, error: null })
  mocks.from.mockImplementation((table: string) => {
    const chain: Record<string, any> = {}
    chain["select"] = chain["eq"] = chain["order"] = chain["range"] = chain["in"] = () => chain
    chain["then"] = (resolve: (value: unknown) => void) => Promise.resolve(resolve({ data: rows[table] || [], error: null }))
    return chain
  })
})
afterEach(cleanup)

describe('supplier dashboard', () => {
  it('shows trial status without opening the account section', async () => {
    render(<MemoryRouter><SupplierDashboard /></MemoryRouter>)
    await screen.findByText('Ny webbplats')
    expect(screen.getByText('Provperiod aktiv')).toBeVisible()
  })

  it('hides projects the agency already answered and nudges unlocked ones toward an offer', async () => {
    render(<MemoryRouter><SupplierDashboard /></MemoryRouter>)
    expect(await screen.findByText('Ny webbplats')).toBeInTheDocument()
    expect(screen.queryByText('Redan besvarat uppdrag')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Upplåst uppdrag/ })).toHaveTextContent('Upplåst · skicka offert')
    expect(screen.getByRole('link', { name: /Ny webbplats/ })).toHaveTextContent('Visa uppdrag')
    expect(screen.getByRole('link', { name: 'Visa alla uppdrag inom era kategorier' })).toHaveAttribute('href', '/dashboard/supplier/uppdrag?vy=matchade')
  })

  it('directs an agency without service categories to its profile and leaves all projects accessible', async () => {
    mocks.categories = []
    render(<MemoryRouter><SupplierDashboard /></MemoryRouter>)
    expect(await screen.findByText('Ny webbplats')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Välj tjänstekategorier' })).toHaveAttribute('href', '/dashboard/supplier/profil')
    expect(screen.getByRole('link', { name: 'Visa alla uppdrag' })).toHaveAttribute('href', '/dashboard/supplier/uppdrag')
  })

  it('lists a paid reservation outside the latest matches and removes a project held by other agencies', async () => {
    mocks.categories = []
    saveOfferDraft('supplier', 'older', { ...emptyOfferForm(), price: '1500' })
    const until = new Date(Date.now() + 86400000).toISOString()
    mocks.rpc.mockResolvedValue({ error: null, data: [
      { project_id: 'new', max_offers: 3, offer_count: 0, slots_taken: 3, my_reserved_until: null },
      { project_id: 'older', max_offers: 3, offer_count: 2, slots_taken: 3, my_reserved_until: until },
      { project_id: 'later', max_offers: 3, offer_count: 0, slots_taken: 1, my_reserved_until: new Date(Date.now() + 172800000).toISOString() },
    ] })
    const baseFrom = mocks.from.getMockImplementation()!
    mocks.from.mockImplementation((table: string) => {
      if (table !== 'unlocked_leads') return baseFrom(table)
      const chain = baseFrom(table)
      chain.then = (resolve: (value: unknown) => void) => Promise.resolve(resolve({ error: null, data: [
        { project_id: 'later', projects: { id: 'later', status: 'active', title: 'Senare uppdrag' } },
        { project_id: 'older', projects: { id: 'older', status: 'active', title: 'Offert om ny logotyp' } },
      ] }))
      return chain
    })
    render(<MemoryRouter><SupplierDashboard /></MemoryRouter>)
    expect(await screen.findByRole('heading', { name: 'Era reserverade offertplatser' })).toBeInTheDocument()
    expect(screen.getByText('Fortsätt med ditt offertutkast')).toBeVisible()
    expect(screen.getByRole('link', { name: /Offert om ny logotyp/ })).toHaveAttribute('href', '/dashboard/supplier/uppdrag/older')
    expect(screen.getByRole('link', { name: 'Fortsätt skriva offert' })).toHaveAttribute('href', '/dashboard/supplier/uppdrag/older')
    expect(screen.queryByRole('link', { name: 'Välj tjänstekategorier' })).not.toBeInTheDocument()
    expect(screen.queryByText('Ny webbplats')).not.toBeInTheDocument()
  })
})
