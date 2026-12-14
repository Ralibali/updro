import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { BuyerProject } from '@/lib/buyerProjects'
import BuyerLayout from '@/components/BuyerLayout'
import BuyerDashboard from './BuyerDashboard'
import BuyerProjects from './BuyerProjects'

const mocks = vi.hoisted(() => ({ from: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'buyer' }, profile: { full_name: 'Anna' } }) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }))
vi.mock('@/components/Navbar', () => ({ default: () => null }))
vi.mock('@/hooks/useBuyerOfferNotifications', () => ({ useBuyerOfferNotifications: () => undefined }))
vi.mock('@/components/shared/PushNotificationCard', () => ({ default: () => null }))

const base: BuyerProject = { id: '0', title: 'Webbshop', status: 'active', category: 'E-handel', budget_range: 'unknown', city: null, created_at: null, view_count: 0, offers: [] }
let rows: BuyerProject[]
let fail: boolean
const eq = vi.fn()

beforeEach(() => {
  vi.clearAllMocks()
  fail = false
  rows = []
  mocks.from.mockImplementation(() => {
    let cursor = ''
    let limit = 0
    const chain = {
      select: () => chain,
      eq: (key: string, value: string) => { eq(key, value); return chain },
      order: () => chain,
      limit: (size: number) => { limit = size; return chain },
      gt: (_key: string, value: string) => { cursor = value; return chain },
      abortSignal: () => Promise.resolve(fail ? { data: null, error: new Error('offline') } : {
        data: rows.filter(p => p.id > cursor).sort((a, b) => a.id.localeCompare(b.id)).slice(0, limit), error: null,
      }),
    }
    return chain
  })
})
afterEach(cleanup)

function openPage(path = '/dashboard/buyer') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/dashboard/buyer" element={<BuyerLayout />}>
      <Route index element={<BuyerDashboard />} />
      <Route path="uppdrag" element={<BuyerProjects />} />
    </Route>
  </Routes></MemoryRouter></QueryClientProvider>)
}

describe('buyer overview and project list', () => {
  it('finds older unanswered offers beyond the first page and opens the same selection in the full list', async () => {
    rows = Array.from({ length: 200 }, (_, index) => ({ ...base, id: String(index).padStart(3, '0'), created_at: '2026-11-21T12:00:00Z' }))
    rows.push({ ...base, id: 'older', title: 'Äldre uppdrag', status: 'closed', created_at: '2026-10-01T12:00:00Z', offers: [
      { status: 'pending', created_at: '2026-11-01T12:00:00Z' }, { status: 'pending', created_at: null }, { status: 'declined', created_at: null },
    ] })
    rows.push({ ...base, id: 'chosen', status: 'closed', title: 'Redan vald byrå', offers: [{ status: 'accepted', created_at: null }] })
    openPage()
    const decisions = await screen.findByRole('region', { name: 'Väntar på ditt beslut' })
    expect(within(decisions).getByRole('link', { name: /Äldre uppdrag.*Jämför 2 offerter/ })).toHaveAttribute('href', '/dashboard/buyer/uppdrag/older#offerter')
    expect(screen.getByRole('link', { name: 'Alla uppdrag 202' })).toBeInTheDocument()
    expect(eq).toHaveBeenCalledWith('buyer_id', 'buyer')
    fireEvent.click(screen.getByRole('link', { name: 'Offerter att besvara 2' }))
    expect(await screen.findByRole('button', { name: 'Väntar på beslut' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Äldre uppdrag' }).closest('a')).toHaveAttribute('href', '/dashboard/buyer/uppdrag/older#offerter')
    fireEvent.click(screen.getByRole('button', { name: 'Alla' }))
    expect(screen.getByRole('heading', { name: 'Äldre uppdrag' }).closest('a')).toHaveAttribute('href', '/dashboard/buyer/uppdrag/older')
    fireEvent.click(screen.getByRole('button', { name: 'Väntar på beslut' }))
    expect(screen.queryByText('Redan vald byrå')).not.toBeInTheDocument()
  })

  it.each(['/dashboard/buyer', '/dashboard/buyer/uppdrag'])('gives an empty account one publishing action on %s', async path => {
    openPage(path)
    const action = await screen.findByRole('link', { name: /Beskriv ditt projekt|Publicera ditt första uppdrag/ })
    expect(action).toHaveAttribute('href', '/publicera')
    expect(screen.queryByRole('link', { name: 'Nytt uppdrag' })).not.toBeInTheDocument()
  })

  it('recovers from a read failure without initially claiming the account is empty', async () => {
    fail = true
    openPage('/dashboard/buyer/uppdrag')
    expect(screen.getByRole('status')).toHaveTextContent('Hämtar')
    expect(await screen.findByRole('alert')).toHaveTextContent('kunde inte hämtas')
    expect(screen.queryByText('Du har inga uppdrag ännu.')).not.toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    expect(await screen.findByText('Du har inga uppdrag ännu.')).toBeInTheDocument()
  })
})
