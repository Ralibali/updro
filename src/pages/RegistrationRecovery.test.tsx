import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RegisterPage from './RegisterPage'
import RegisterSupplierPage from './RegisterSupplierPage'
import { categoryLabel } from '@/lib/constants'

const mocks = vi.hoisted(() => ({ signUp: vi.fn(), insert: vi.fn(), track: vi.fn(), info: vi.fn() }))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ signUp: mocks.signUp }) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ insert: mocks.insert }) } }))
vi.mock('@/components/Navbar', () => ({ default: () => <nav /> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer /> }))
vi.mock('@/lib/analytics', () => ({ trackSignUp: mocks.track, trackAgencySignupStarted: vi.fn(), trackCampaignCodeApplied: vi.fn() }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: mocks.info } }))

function Path() {
  const { pathname, search } = useLocation()
  return <output aria-label="Current path">{pathname + search}</output>
}
function mount(role: 'buyer' | 'supplier') {
  render(<MemoryRouter initialEntries={[role === 'buyer' ? '/registrera' : '/registrera/byra']}>
    <Path />{role === 'buyer' ? <RegisterPage /> : <RegisterSupplierPage />}
  </MemoryRouter>)
  if (role === 'supplier') {
    fireEvent.change(screen.getByLabelText('Byrånamn *'), { target: { value: 'Syntetisk byrå' } })
    fireEvent.click(screen.getByRole('button', { name: categoryLabel('Webbutveckling') }))
  }
  fireEvent.change(screen.getByLabelText(role === 'buyer' ? 'Namn *' : 'Ditt namn *'), { target: { value: 'Testperson' } })
  fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'user@example.test' } })
  fireEvent.change(screen.getByLabelText('Lösenord *'), { target: { value: 'test-password' } })
  fireEvent.click(screen.getByRole('checkbox', { name: /Jag godkänner/ }))
}
const submitButton = (role: 'buyer' | 'supplier') => screen.getByRole('button', { name: role === 'buyer' ? 'Skapa beställarkonto' : 'Skapa byråkonto' })

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  mocks.signUp.mockResolvedValue({ error: null })
  mocks.insert.mockResolvedValue({ error: null })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe.each(['buyer', 'supplier'] as const)('%s registration recovery', role => {
  it('unlocks the form after a thrown network error and keeps all inputs for retry', async () => {
    mocks.signUp.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mount(role)
    fireEvent.click(submitButton(role))
    expect(await screen.findByRole('alert')).toHaveTextContent('Dina uppgifter finns kvar')
    expect(screen.getByLabelText('E-post *')).toHaveValue('user@example.test')
    expect(screen.getByLabelText('Lösenord *')).toHaveValue('test-password')
    expect(submitButton(role)).toBeEnabled()
    fireEvent.click(submitButton(role))
    await waitFor(() => expect(screen.getByLabelText('Current path')).toHaveTextContent('/logga-in?email=user%40example.test&check_email=true'))
    expect(mocks.signUp).toHaveBeenCalledTimes(2)
  })

  it('confirms the created account even if newsletter or analytics fails', async () => {
    mocks.insert.mockRejectedValue(new TypeError('Failed to fetch'))
    mocks.track.mockImplementation(() => { throw new Error('analytics unavailable') })
    mount(role)
    fireEvent.click(screen.getByRole('checkbox', { name: /nyheter och tips/ }))
    fireEvent.click(submitButton(role))
    await waitFor(() => expect(screen.getByLabelText('Current path')).toHaveTextContent('/logga-in?email=user%40example.test&check_email=true'))
    expect(mocks.signUp).toHaveBeenCalledTimes(1)
    expect(mocks.info).toHaveBeenCalledWith(expect.stringContaining('Kontot är skapat'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
