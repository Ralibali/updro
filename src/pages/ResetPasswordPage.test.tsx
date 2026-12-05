import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ResetPasswordPage from './ResetPasswordPage'

const mocks = vi.hoisted(() => ({ initialize: vi.fn(), getSession: vi.fn(), onAuthStateChange: vi.fn(), reset: vi.fn(), update: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: {
  initialize: mocks.initialize, getSession: mocks.getSession, onAuthStateChange: mocks.onAuthStateChange,
  resetPasswordForEmail: mocks.reset, updateUser: mocks.update,
} } }))
vi.mock('@/components/Navbar', () => ({ default: () => <nav /> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer /> }))

let authEvent: (event: AuthChangeEvent, session: Session | null) => void
const session = (id = 'recovery-user') => ({ user: { id, email: `${id}@example.test` } }) as Session
const mount = () => render(<MemoryRouter><ResetPasswordPage /></MemoryRouter>)
const fillPassword = async (value = 'a-new-password') => {
  fireEvent.change(await screen.findByLabelText('Nytt lösenord'), { target: { value } })
  fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value } })
}

beforeEach(() => {
  vi.resetAllMocks()
  window.history.replaceState({}, '', '/aterstall-losenord')
  mocks.initialize.mockResolvedValue({ error: null })
  mocks.getSession.mockResolvedValue({ data: { session: null }, error: null })
  mocks.reset.mockResolvedValue({ error: null })
  mocks.update.mockResolvedValue({ error: null })
  mocks.onAuthStateChange.mockImplementation(listener => {
    authEvent = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
})
afterEach(cleanup)

describe('password recovery', () => {
  it('sends to the fixed Updro callback, normalizes email and limits repeat requests', async () => {
    mount()
    fireEvent.change(await screen.findByLabelText('E-post'), { target: { value: 'User@Example.test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka återställningslänk' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Om adressen finns registrerad')
    expect(mocks.reset).toHaveBeenCalledExactlyOnceWith('user@example.test', { redirectTo: 'https://updro.se/aterstall-losenord' })
    expect(screen.getByRole('button', { name: /Skicka igen om/ })).toBeDisabled()
  })

  it('waits for Supabase initialization and accepts recovery already handled before the page mounted', async () => {
    let finish!: (value: { error: null }) => void
    mocks.initialize.mockReturnValue(new Promise(resolve => { finish = resolve }))
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mount()
    expect(screen.getByRole('status')).toHaveTextContent('Kontrollerar din länk')
    expect(screen.queryByLabelText('Nytt lösenord')).not.toBeInTheDocument()
    await act(async () => { finish({ error: null }) })
    expect(await screen.findByLabelText('Nytt lösenord')).toBeInTheDocument()
    expect(screen.getByText('recovery-user@example.test')).toBeInTheDocument()
    // No PASSWORD_RECOVERY event or hash is needed after SDK initialization.
    expect(window.location.hash).toBe('')
  })

  it('does not use a previous account when the incoming recovery link was rejected', async () => {
    window.history.replaceState({}, '', '/aterstall-losenord#error=access_denied&error_code=otp_expired&error_description=private')
    mocks.initialize.mockResolvedValue({ error: { name: 'AuthImplicitGrantRedirectError' } })
    mocks.getSession.mockResolvedValue({ data: { session: session('other-account') }, error: null })
    mount()
    expect(await screen.findByRole('alert')).toHaveTextContent('gått ut')
    expect(screen.getByLabelText('E-post')).toBeInTheDocument()
    await act(async () => { authEvent('INITIAL_SESSION', session('other-account')) })
    expect(screen.queryByLabelText('Nytt lösenord')).not.toBeInTheDocument()
    expect(mocks.getSession).not.toHaveBeenCalled()
    expect(mocks.update).not.toHaveBeenCalled()
    expect(window.location.hash).toBe('')
  })

  it('keeps the email and permits a retry when sending the link throws', async () => {
    mocks.reset.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mount()
    fireEvent.change(await screen.findByLabelText('E-post'), { target: { value: 'user@example.test' } })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka återställningslänk' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('kunde inte nås')
    expect(screen.getByLabelText('E-post')).toHaveValue('user@example.test')
    expect(screen.getByRole('button', { name: 'Skicka återställningslänk' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Skicka återställningslänk' }))
    expect(await screen.findByRole('status')).toHaveTextContent('återställningslänk')
    expect(mocks.reset).toHaveBeenCalledTimes(2)
  })

  it('validates matching passwords before saving and ends in a single success state', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mount()
    await fillPassword()
    fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value: 'different-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(screen.getByRole('alert')).toHaveTextContent('matchar inte')
    expect(mocks.update).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Bekräfta lösenord'), { target: { value: 'a-new-password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Ditt lösenord är uppdaterat')
    expect(mocks.update).toHaveBeenCalledExactlyOnceWith({ password: 'a-new-password' })
    expect(screen.queryByLabelText('Nytt lösenord')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Fortsätt till mitt konto' })).toHaveAttribute('href', '/logga-in')
  })

  it.each([
    [{ code: 'same_password' }, 'annat lösenord'],
    [{ code: 'weak_password' }, 'säkerhetskraven'],
    [{ name: 'AuthRetryableFetchError' }, 'anslutningen'],
  ])('keeps a valid recovery session and explains a password rejection: %j', async (error, message) => {
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mocks.update.mockResolvedValueOnce({ error })
    mount()
    await fillPassword()
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByLabelText('Nytt lösenord')).toHaveValue('a-new-password')
    expect(screen.getByRole('button', { name: 'Spara nytt lösenord' })).toBeEnabled()
    expect(screen.queryByText(/gått ut/)).not.toBeInTheDocument()
  })

  it('offers a new link when the authenticated recovery session has expired', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mocks.update.mockResolvedValueOnce({ error: { name: 'AuthSessionMissingError' } })
    mount()
    await fillPassword()
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Begär en ny')
    expect(screen.getByLabelText('E-post')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nytt lösenord')).not.toBeInTheDocument()
  })

  it('keeps the password form usable after a thrown save request', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mocks.update.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    mount()
    await fillPassword()
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Kontrollera anslutningen')
    expect(screen.getByLabelText('Bekräfta lösenord')).toHaveValue('a-new-password')
    fireEvent.click(screen.getByRole('button', { name: 'Spara nytt lösenord' }))
    expect(await screen.findByRole('status')).toHaveTextContent('uppdaterat')
  })

  it('retains the input through token refresh, but clears it when the account changes', async () => {
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mount()
    await fillPassword()
    await act(async () => { authEvent('TOKEN_REFRESHED', session()) })
    expect(screen.getByLabelText('Nytt lösenord')).toHaveValue('a-new-password')
    await act(async () => { authEvent('SIGNED_IN', session('different-user')) })
    expect(screen.getByLabelText('Nytt lösenord')).toHaveValue('')
    expect(screen.getByText('different-user@example.test')).toBeInTheDocument()
  })

  it('prevents a duplicate save and does not display stale success after sign-out', async () => {
    let finish!: (value: { error: null }) => void
    mocks.getSession.mockResolvedValue({ data: { session: session() }, error: null })
    mocks.update.mockReturnValue(new Promise(resolve => { finish = resolve }))
    mount()
    await fillPassword()
    const form = screen.getByRole('button', { name: 'Spara nytt lösenord' }).closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    expect(mocks.update).toHaveBeenCalledTimes(1)
    await act(async () => { authEvent('SIGNED_OUT', null); finish({ error: null }) })
    expect(await screen.findByLabelText('E-post')).toBeInTheDocument()
    expect(screen.queryByText('Ditt lösenord är uppdaterat.')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Skicka återställningslänk' })).toBeEnabled())
  })
})
