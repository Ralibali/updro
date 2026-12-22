import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardRedirect from '@/components/DashboardRedirect'
import { AuthProvider, useAuth } from './useAuth'

const { from, rpc, getSession, onAuthStateChange, insert } = vi.hoisted(() => ({
  from: vi.fn(), rpc: vi.fn(), getSession: vi.fn(), onAuthStateChange: vi.fn(), insert: vi.fn(),
}))

vi.mock('@/integrations/supabase/client', () => ({
  supabase: { from, rpc, auth: { getSession, onAuthStateChange } },
}))

type Role = 'admin' | 'supplier' | 'buyer'
type ProfileResult = { data: { id: string; role: Role }; error: null }
type AuthListener = (event: AuthChangeEvent, session: Session | null) => void

const profiles = new Map<string, (value: ProfileResult) => void>()
let authEvent: AuthListener

function session(id: string): Session {
  return { user: { id } } as Session
}

function LocationInfo() {
  const { pathname, search, hash } = useLocation()
  const { user, profile, supplierProfile } = useAuth()
  return <>
    <output aria-label="Path">{pathname + search + hash}</output>
    <output aria-label="Account">{[user?.id, profile?.id, supplierProfile?.id].join('/')}</output>
  </>
}

function mount(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <LocationInfo />
        <Routes>
          <Route path="/dashboard" element={<ProtectedRoute><DashboardRedirect /></ProtectedRoute>} />
          <Route path="/admin/*" element={<ProtectedRoute role="admin"><h1>Admin workspace</h1></ProtectedRoute>} />
          <Route path="/dashboard/buyer/*" element={<ProtectedRoute role="buyer"><h1>Buyer workspace</h1></ProtectedRoute>} />
          <Route path="/dashboard/supplier/*" element={<ProtectedRoute role="supplier"><h1>Supplier workspace</h1></ProtectedRoute>} />
          <Route path="*" element={<h1>Public page</h1>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

async function notify(event: AuthChangeEvent, id?: string) {
  await act(async () => { authEvent(event, id ? session(id) : null) })
}

async function finishProfile(id: string, role: Role) {
  await waitFor(() => expect(profiles.get(id)).toBeTypeOf('function'))
  await act(async () => { profiles.get(id)!({ data: { id, role }, error: null }) })
}

beforeEach(() => {
  vi.resetAllMocks()
  localStorage.clear()
  profiles.clear()
  getSession.mockReturnValue(new Promise(() => {}))
  onAuthStateChange.mockImplementation((listener: AuthListener) => {
    authEvent = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  from.mockImplementation((table: string) => ({
    insert,
    select: () => ({
      eq: (_: string, id: string) => ({
        single: () => table === 'profiles'
          ? new Promise<ProfileResult>(resolve => profiles.set(id, resolve))
          : Promise.resolve({ data: { id }, error: null }),
      }),
    }),
  }))
  rpc.mockResolvedValue({ data: [], error: null })
  insert.mockResolvedValue({ error: null })
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('route access across session transitions', () => {
  it.each([
    ['buyer', '/dashboard/buyer', 'Buyer workspace'],
    ['supplier', '/dashboard/supplier', 'Supplier workspace'],
    ['admin', '/admin', 'Admin workspace'],
  ] as const)('opens the shared dashboard only after the %s account is known', async (role, path, label) => {
    mount('/dashboard?next=/admin')
    await notify('INITIAL_SESSION', role)
    expect(screen.queryByText(label)).not.toBeInTheDocument()
    expect(decodeURIComponent(screen.getByLabelText('Path').textContent ?? '')).toBe('/dashboard?next=/admin')
    await finishProfile(role, role)
    expect(await screen.findByRole('heading', { name: label })).toBeInTheDocument()
    expect(screen.getByLabelText('Path').textContent).toBe(path)
  })

  it('requires login before choosing a workspace from the shared dashboard', async () => {
    mount('/dashboard')
    await notify('INITIAL_SESSION')
    await waitFor(() => expect(screen.getByLabelText('Path').textContent).toBe('/logga-in?next=%2Fdashboard'))
    expect(screen.queryByText(/workspace/)).not.toBeInTheDocument()
  })

  it('opens the buyer workspace even if claiming an earlier guest lead is temporarily unavailable', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    rpc.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mount('/dashboard/buyer')
    await notify('INITIAL_SESSION', 'buyer')
    await finishProfile('buyer', 'buyer')
    expect(await screen.findByText('Buyer workspace')).toBeInTheDocument()
    expect(screen.getByLabelText('Account')).toHaveTextContent('buyer/buyer/')
  })

  it('retains a pending project after transport failure and removes it only after a successful retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const pending = JSON.stringify({ title: 'Sparat uppdrag', description: 'En brief som inte får försvinna.', category: 'Webbutveckling' })
    localStorage.setItem('pending_project', pending)
    insert.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mount('/dashboard/buyer')
    await notify('INITIAL_SESSION', 'buyer')
    await finishProfile('buyer', 'buyer')
    expect(await screen.findByText('Buyer workspace')).toBeInTheDocument()
    expect(localStorage.getItem('pending_project')).toBe(pending)
    await notify('USER_UPDATED', 'buyer')
    await finishProfile('buyer', 'buyer')
    await waitFor(() => expect(localStorage.getItem('pending_project')).toBeNull())
    expect(insert).toHaveBeenCalledTimes(2)
    expect(insert).toHaveBeenLastCalledWith(expect.objectContaining({ buyer_id: 'buyer', title: 'Sparat uppdrag' }))
  })

  it.each([
    ['buyer', '/dashboard/buyer/uppdrag', 'Buyer workspace'],
    ['supplier', '/dashboard/supplier/offerter', 'Supplier workspace'],
    ['admin', '/admin/uppdrag', 'Admin workspace'],
  ] as const)('opens the requested %s workspace after its profile loads', async (role, path, label) => {
    mount(path)
    await notify('INITIAL_SESSION', role)
    expect(screen.queryByText(label)).not.toBeInTheDocument()
    await finishProfile(role, role)
    expect(await screen.findByRole('heading', { name: label })).toBeInTheDocument()
    await notify('SIGNED_OUT')
    await waitFor(() => expect(screen.getByLabelText('Path')).toHaveTextContent('/logga-in?next=' + encodeURIComponent(path)))
    expect(screen.queryByText(label)).not.toBeInTheDocument()
    expect(screen.getByLabelText('Account')).toHaveTextContent('//')
  })

  it('hides the previous role as soon as a different account signs in', async () => {
    mount('/admin')
    await notify('INITIAL_SESSION', 'first')
    await finishProfile('first', 'admin')
    expect(await screen.findByRole('heading', { name: 'Admin workspace' })).toBeInTheDocument()
    await notify('SIGNED_IN', 'second')
    expect(screen.queryByText('Admin workspace')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Account')).toHaveTextContent('second//')
    await finishProfile('second', 'buyer')
    expect(screen.queryByText('Admin workspace')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Account')).toHaveTextContent('second/second/')
  })

  it('discards the older profile if it arrives after the new session is ready', async () => {
    mount('/dashboard/buyer/uppdrag')
    await notify('INITIAL_SESSION', 'previous')
    await waitFor(() => expect(profiles.has('previous')).toBe(true))
    await notify('SIGNED_IN', 'current')
    await finishProfile('current', 'buyer')
    expect(await screen.findByText('Buyer workspace')).toBeInTheDocument()
    await finishProfile('previous', 'supplier')
    expect(screen.getByLabelText('Account')).toHaveTextContent('current/current/')
    expect(screen.getByText('Buyer workspace')).toBeInTheDocument()
  })

  it('keeps a signed-out visitor on the login page when an old profile resolves', async () => {
    const target = '/admin/uppdrag?filter=nya#lista'
    mount(target)
    await notify('INITIAL_SESSION', 'previous')
    await waitFor(() => expect(profiles.has('previous')).toBe(true))
    await notify('SIGNED_OUT')
    await finishProfile('previous', 'admin')
    expect(screen.getByLabelText('Path')).toHaveTextContent('/logga-in?next=' + encodeURIComponent(target))
    expect(screen.getByLabelText('Account').textContent).toBe('//')
    expect(screen.queryByText('Admin workspace')).not.toBeInTheDocument()
  })
})
