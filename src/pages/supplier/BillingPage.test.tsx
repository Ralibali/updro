import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import ProtectedRoute from '@/components/ProtectedRoute'
import { AuthProvider } from '@/hooks/useAuth'
import BillingPage from './BillingPage'

const { from, rpc, invoke, onAuthStateChange } = vi.hoisted(() => ({
  from: vi.fn(), rpc: vi.fn(), invoke: vi.fn(), onAuthStateChange: vi.fn(),
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from, rpc, functions: { invoke }, auth: { onAuthStateChange } },
}))

let authEvent: (event: AuthChangeEvent, session: Session | null) => void

const callsTo = (name: string) => invoke.mock.calls.filter(([called]) => called === name).length
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))
const settle = () => act(async () => { await wait(300) })

const openBilling = async (search = '') => {
  window.history.replaceState({}, '', '/dashboard/supplier/fakturering' + search)
  render(
    <MemoryRouter initialEntries={['/dashboard/supplier/fakturering' + search]}>
      <AuthProvider>
        <ProtectedRoute role="supplier"><BillingPage /></ProtectedRoute>
      </AuthProvider>
    </MemoryRouter>,
  )
  await act(async () => { authEvent('INITIAL_SESSION', { user: { id: 'byra-1' } } as Session) })
}

beforeEach(() => {
  vi.resetAllMocks()
  onAuthStateChange.mockImplementation(listener => {
    authEvent = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  // The database answers with a new object every time, as it does in production.
  from.mockImplementation((table: string) => ({
    select: () => ({ eq: () => ({ single: async () => ({
      data: table === 'profiles' ? { id: 'byra-1', role: 'supplier' } : { id: 'byra-1', plan: 'trial', lead_credits: 5 },
      error: null,
    }) }) }),
  }))
  invoke.mockImplementation(async (name: string) => {
    await wait(5)
    return name === 'check-subscription'
      ? { data: { subscribed: false, plan: 'payg', subscription_end: null, credits: { lead_credits: 5, trial_leads_used: 0, trial_ends_at: null, history: [] } }, error: null }
      : { data: { purchase_type: 'lead' }, error: null }
  })
})

afterEach(() => { cleanup() })

describe('BillingPage', () => {
  it('asks for the subscription once, not for as long as the page is open', async () => {
    await openBilling()
    await waitFor(() => expect(screen.getByText('leads kvar att låsa upp')).toBeInTheDocument())
    await settle()
    expect(callsTo('check-subscription')).toBe(1)
    expect(screen.queryByLabelText('Kontrollerar abonnemang')).not.toBeInTheDocument()
  })

  it('confirms a purchase once when Stripe sends the agency back', async () => {
    await openBilling('?success=true&session_id=cs_test_1')
    await waitFor(() => expect(callsTo('confirm-checkout')).toBeGreaterThan(0))
    await settle()
    expect(callsTo('confirm-checkout')).toBe(1)
  })
})
