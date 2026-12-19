import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from '@/test/router'
import MatchedProjectsPage from './MatchedProjectsPage'

const mocks = vi.hoisted(() => ({ fail: false, from: vi.fn(), rpc: vi.fn(), categoryFilter: vi.fn(), user: { id: 'supplier' }, projectRows: null as unknown[] | null, unlockedRows: null as unknown[] | null }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.user, supplierProfile: { categories: ['Webbutveckling'], lead_credits: 2 }, profile: null }) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from, rpc: mocks.rpc } }))
vi.mock('@/components/TrialBanner', () => ({ default: () => null }))
const project = { id: 'open', title: 'Ny webbplats', description: 'En beskrivning av webbplatsen', category: 'Webbutveckling', budget_range: 'small', city: 'Malmö', status: 'active', offer_count: 1, max_offers: 3, created_at: '2026-09-07T12:00:00Z', buyer_id: 'buyer' }
beforeEach(() => {
  vi.clearAllMocks(); mocks.fail = false; mocks.projectRows = null; mocks.unlockedRows = null
  mocks.rpc.mockResolvedValue({ data: null, error: { message: 'slot summary not deployed' } })
  mocks.from.mockImplementation((table: string) => {
    const chain: Record<string, any> = {}
    chain["select"] = chain["eq"] = chain["order"] = chain["limit"] = () => chain
    chain["in"] = (column: string, values: string[]) => { mocks.categoryFilter(column, values); return chain }
    chain["then"] = (resolve: (value: unknown) => void) => Promise.resolve(resolve({
      data: mocks.fail ? null : table === 'projects'
        ? mocks.projectRows ?? [project, { ...project, id: 'full', title: 'Fullt uppdrag', offer_count: 3 }]
        : mocks.unlockedRows ?? [{ project_id: 'closed', projects: { ...project, id: 'closed', title: 'Tidigare upplåst uppdrag', status: 'closed' } }],
      error: mocks.fail ? { message: 'Network failed' } : null,
    }))
    return chain
  })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })
const open = () => render(<MemoryRouter><MatchedProjectsPage /></MemoryRouter>)
function LocationControls() {
  const { search } = useLocation()
  const navigate = useNavigate()
  return <><output aria-label="Adressens urval">{search}</output><button onClick={() => navigate(-1)}>Tillbaka</button></>
}
describe('browsing supplier projects', () => {
  it('restores the linked view and browser history while preserving other query parameters', async () => {
    mocks.projectRows = [project, { ...project, id: 'design', title: 'Ny logotyp', category: 'Grafisk design/UX' }]
    render(<MemoryRouter initialEntries={['/dashboard/supplier/uppdrag?vy=upplasta&ref=test']}><MatchedProjectsPage /><LocationControls /></MemoryRouter>)
    expect(await screen.findByRole('link', { name: 'Tidigare upplåst uppdrag' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Upplåsta' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Mina kategorier' }))
    expect(await screen.findByRole('link', { name: 'Ny webbplats' })).toBeInTheDocument()
    expect(mocks.categoryFilter).toHaveBeenCalledWith('category', expect.arrayContaining(['Webbutveckling']))
    expect(screen.queryByText('Ny logotyp')).not.toBeInTheDocument()
    expect(screen.queryByText('Tidigare upplåst uppdrag')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Adressens urval')).toHaveTextContent('?vy=matchade&ref=test')
    fireEvent.click(screen.getByRole('button', { name: 'Alla uppdrag' }))
    expect(screen.getByLabelText('Adressens urval')).toHaveTextContent('?ref=test')
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka' }))
    expect(screen.getByRole('button', { name: 'Mina kategorier' })).toHaveAttribute('aria-pressed', 'true')
    await screen.findByRole('link', { name: 'Ny webbplats' })
  })
  it('lets suppliers inspect available projects and keeps closed unlocked projects accessible', async () => {
    open()
    expect(await screen.findByRole('link', { name: 'Ny webbplats' })).toHaveAttribute('href', '/dashboard/supplier/uppdrag/open')
    expect(screen.queryByText('Fullt uppdrag')).not.toBeInTheDocument()
    expect(screen.queryByText('Tidigare upplåst uppdrag')).not.toBeInTheDocument()
    expect(screen.getByText('Tillgängligheten kontrolleras vid upplåsning')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Upplåsta' }))
    expect(screen.getByRole('link', { name: 'Kontakt och offert' })).toHaveAttribute('href', '/dashboard/supplier/uppdrag/closed')
    expect(screen.getByText('Tar inte emot fler offerter')).toBeInTheDocument()
  })
  it('counts reserved slots, but keeps the agency’s own reserved project listed', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-06T12:00:00Z'))
    mocks.projectRows = [project, { ...project, id: 'held', title: 'Reserverat uppdrag' }]
    mocks.unlockedRows = [{ project_id: 'open', projects: project }]
    mocks.rpc.mockResolvedValue({ data: [
      { project_id: 'open', max_offers: 3, offer_count: 1, slots_taken: 3, my_reserved_until: '2026-11-07T12:00:00Z' },
      { project_id: 'held', max_offers: 3, offer_count: 1, slots_taken: 3, my_reserved_until: null },
    ], error: null })
    open()
    expect(await screen.findByRole('link', { name: 'Ny webbplats' })).toBeInTheDocument()
    expect(screen.getByText('Er offertplats är reserverad till 7 november kl. 13:00')).toBeInTheDocument()
    expect(screen.queryByText('Reserverat uppdrag')).not.toBeInTheDocument()
  })
  it('searches the current selection and resets an empty search', async () => {
    open(); await screen.findByText('Ny webbplats')
    fireEvent.change(screen.getByLabelText('Sök uppdrag'), { target: { value: 'Saknas helt' } })
    expect(screen.queryByRole('link', { name: 'Ny webbplats' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Visa alla uppdrag' }))
    expect(screen.getByRole('link', { name: 'Ny webbplats' })).toBeInTheDocument()
  })
  it('distinguishes a read failure from no projects and offers recovery', async () => {
    mocks.fail = true; open()
    expect(await screen.findByRole('alert')).toHaveTextContent('Uppdragen kunde inte hämtas')
    expect(screen.queryByText('Inga uppdrag i urvalet just nu')).not.toBeInTheDocument()
    mocks.fail = false; fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    expect(await screen.findByRole('link', { name: 'Ny webbplats' })).toBeInTheDocument()
  })
})
