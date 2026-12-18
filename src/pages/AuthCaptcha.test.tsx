import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { authCaptchaSiteKey, captchaOptions } from '@/lib/authCaptcha'

const mocks = vi.hoisted(() => ({
  siteKey: null as string | null,
  signIn: vi.fn(), signUp: vi.fn(), resend: vi.fn(), reset: vi.fn(), onAuthStateChange: vi.fn(),
}))
vi.mock('@/lib/authCaptcha', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/authCaptcha')>()
  return { ...actual, authCaptchaSiteKey: (env?: Parameters<typeof actual.authCaptchaSiteKey>[0]) => env ? actual.authCaptchaSiteKey(env) : mocks.siteKey }
})
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ signIn: mocks.signIn, signUp: mocks.signUp, profile: null }) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { auth: { resend: mocks.resend, resetPasswordForEmail: mocks.reset, onAuthStateChange: mocks.onAuthStateChange, getSession: vi.fn().mockResolvedValue({ data: { session: null } }) } } }))
vi.mock('@/components/Navbar', () => ({ default: () => <nav /> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer /> }))
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'
import ResetPasswordPage from './ResetPasswordPage'
import ResendConfirmation from '@/components/ResendConfirmation'

// A local stand-in for Cloudflare's widget: no network request is made.
let solve: (token: string) => void
const turnstile = {
  render: vi.fn((_el: HTMLElement, options: { callback: (token: string) => void }) => { solve = options.callback; return 'widget-1' }),
  reset: vi.fn(),
  remove: vi.fn(),
}

beforeEach(() => {
  vi.resetAllMocks()
  mocks.siteKey = 'site-key'
  window.turnstile = turnstile
  turnstile.render.mockImplementation((_el, options) => { solve = options.callback; return 'widget-1' })
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
  mocks.signIn.mockResolvedValue({ error: null })
  mocks.signUp.mockResolvedValue({ error: { message: 'Avbrutet i testet.' } })
  mocks.resend.mockResolvedValue({ error: null })
  mocks.reset.mockResolvedValue({ data: null, error: null })
  mocks.onAuthStateChange.mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } })
})
afterEach(() => { cleanup(); delete window.turnstile; vi.unstubAllGlobals() })

describe('authCaptchaSiteKey', () => {
  it('is off unless the flag is true and a site key is set', () => {
    expect(authCaptchaSiteKey({})).toBeNull()
    expect(authCaptchaSiteKey({ VITE_TURNSTILE_SITE_KEY: 'k' })).toBeNull()
    expect(authCaptchaSiteKey({ VITE_AUTH_CAPTCHA_ENABLED: 'false', VITE_TURNSTILE_SITE_KEY: 'k' })).toBeNull()
    expect(authCaptchaSiteKey({ VITE_AUTH_CAPTCHA_ENABLED: 'true', VITE_TURNSTILE_SITE_KEY: ' ' })).toBeNull()
    expect(authCaptchaSiteKey({ VITE_AUTH_CAPTCHA_ENABLED: 'true', VITE_TURNSTILE_SITE_KEY: 'k' })).toBe('k')
    expect(captchaOptions(null)).toEqual({})
    expect(captchaOptions('t')).toEqual({ captchaToken: 't' })
  })
})

describe('with CAPTCHA on', () => {
  it('waits for the check before login, sends the token once and asks for a new one', async () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('E-post'), { target: { value: 'user@example.test' } })
    fireEvent.change(screen.getByLabelText('Lösenord'), { target: { value: 'password' } })
    const button = screen.getByRole('button', { name: 'Logga in' })
    expect(button).toBeDisabled()
    await waitFor(() => expect(turnstile.render).toHaveBeenCalledWith(expect.any(HTMLElement), expect.objectContaining({ sitekey: 'site-key' })))
    act(() => solve('token-1'))
    expect(button).toBeEnabled()
    fireEvent.click(button)
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledWith('user@example.test', 'password', 'token-1'))
    await waitFor(() => expect(turnstile.reset).toHaveBeenCalledWith('widget-1'))
    expect(screen.getByRole('button', { name: 'Logga in' })).toBeDisabled()
  })

  it('sends the token with buyer registration', async () => {
    render(<MemoryRouter><RegisterPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Namn *'), { target: { value: 'Testperson' } })
    fireEvent.change(screen.getByLabelText('E-post *'), { target: { value: 'new@example.test' } })
    fireEvent.change(screen.getByLabelText('Lösenord *'), { target: { value: 'local-password' } })
    fireEvent.click(screen.getByRole('checkbox', { name: /Jag godkänner/ }))
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled())
    act(() => solve('token-2'))
    fireEvent.click(screen.getByRole('button', { name: 'Skapa beställarkonto' }))
    await waitFor(() => expect(mocks.signUp).toHaveBeenCalledWith(expect.objectContaining({ captcha_token: 'token-2' })))
  })

  it('sends the token with a password reset request', async () => {
    render(<MemoryRouter><ResetPasswordPage /></MemoryRouter>)
    const email = await screen.findByLabelText('E-post')
    fireEvent.change(email, { target: { value: 'user@example.test' } })
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled())
    act(() => solve('token-3'))
    fireEvent.click(screen.getByRole('button', { name: 'Skicka återställningslänk' }))
    await waitFor(() => expect(mocks.reset).toHaveBeenCalledWith('user@example.test', expect.objectContaining({ captchaToken: 'token-3' })))
  })

  it('shows its own check for a standalone confirmation resend', async () => {
    render(<ResendConfirmation email="user@example.test" />)
    const button = screen.getByRole('button', { name: 'Skicka bekräftelse igen' })
    expect(button).toBeDisabled()
    await waitFor(() => expect(turnstile.render).toHaveBeenCalled())
    act(() => solve('token-4'))
    fireEvent.click(button)
    await waitFor(() => expect(mocks.resend).toHaveBeenCalledWith(expect.objectContaining({
      options: expect.objectContaining({ captchaToken: 'token-4' }),
    })))
  })
})

describe('with CAPTCHA off', () => {
  beforeEach(() => { mocks.siteKey = null })

  it('loads no widget and logs in as before', async () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('E-post'), { target: { value: 'user@example.test' } })
    fireEvent.change(screen.getByLabelText('Lösenord'), { target: { value: 'password' } })
    fireEvent.click(screen.getByRole('button', { name: 'Logga in' }))
    await waitFor(() => expect(mocks.signIn).toHaveBeenCalledWith('user@example.test', 'password', null))
    expect(turnstile.render).not.toHaveBeenCalled()
    expect(document.querySelector('script[src*="challenges.cloudflare.com"]')).toBeNull()
  })
})
