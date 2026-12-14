import PasswordInput from '@/components/PasswordInput'
import { useEffect, useRef, useState } from 'react'
import { useAuthCaptcha } from '@/hooks/useAuthCaptcha'
import { captchaOptions } from '@/lib/authCaptcha'
import { Link } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { Loader2, Mail } from 'lucide-react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supabase } from '@/integrations/supabase/client'
import { privatePageMeta } from '@/lib/privateSeo'
import { setSEOMeta } from '@/lib/seoHelpers'
import { expiredRecoverySession, passwordUpdateErrorMessage, resetRequestErrorMessage } from '@/lib/authMessages'

type RecoveryMode = 'checking' | 'request' | 'update' | 'success'
const expiredLinkMessage = 'Länken är ogiltig eller har gått ut. Begär en ny återställningslänk nedan.'

export default function ResetPasswordPage() {
  const [mode, setMode] = useState<RecoveryMode>('checking')
  const [email, setEmail] = useState('')
  const [accountEmail, setAccountEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [remaining, setRemaining] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const captcha = useAuthCaptcha('password_reset')
  const busy = useRef(false)
  const activeUserId = useRef<string | null>(null)

  useEffect(() => {
    setSEOMeta(privatePageMeta('/aterstall-losenord'))
    let mounted = true
    let initialized = false
    let latestSession: Session | null | undefined
    const callbackParams = new URLSearchParams(window.location.hash.slice(1) || window.location.search)
    const hadRecoveryLink = callbackParams.get('type') === 'recovery'

    const acceptSession = (session: Session | null) => {
      if (!mounted) return
      activeUserId.current = session?.user.id ?? null
      setAccountEmail(session?.user.email ?? '')
      setPassword('')
      setConfirmPassword('')
      setMode(session ? 'update' : 'request')
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      latestSession = session
      if (!mounted || !initialized) return
      // TOKEN_REFRESHED and USER_UPDATED must not erase a password being typed.
      if (event === 'SIGNED_OUT' || event === 'PASSWORD_RECOVERY'
        || (event === 'SIGNED_IN' && session?.user.id !== activeUserId.current)) {
        acceptSession(session)
        setMessage('')
        setError('')
      }
    })

    const initialize = async () => {
      try {
        // The SDK may consume the hash and emit PASSWORD_RECOVERY before this
        // lazy-loaded page mounts. Its initialized session is authoritative.
        const { error: initializationError } = await supabase.auth.initialize()
        if (!mounted) return
        if (initializationError) {
          setMode('request')
          setError(initializationError.name === 'AuthRetryableFetchError'
            ? 'Länken kunde inte kontrolleras. Kontrollera anslutningen och öppna mejlets länk igen.'
            : expiredLinkMessage)
          return
        }
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (!mounted) return
        if (sessionError) throw sessionError
        const session = latestSession === undefined ? data.session : latestSession
        acceptSession(session)
        if (!session && hadRecoveryLink) setError(expiredLinkMessage)
      } catch {
        if (mounted) {
          setMode('request')
          setError('Kontot kunde inte kontrolleras. Kontrollera anslutningen och öppna mejlets länk igen, eller begär en ny länk.')
        }
      } finally {
        initialized = true
        // Wait until Supabase has read the callback before removing credentials
        // and error details from the address bar and browser history entry.
        if (mounted) window.history.replaceState(window.history.state, '', '/aterstall-losenord')
      }
    }
    void initialize()
    return () => { mounted = false; subscription.unsubscribe() }
  }, [])

  useEffect(() => {
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setRemaining(value => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [remaining])

  const requestReset = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy.current || remaining > 0 || captcha.missing) return
    busy.current = true
    setLoading(true)
    setError('')
    setMessage('')
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: 'https://updro.se/aterstall-losenord',
        ...captchaOptions(captcha.token),
      })
      if (resetError) {
        setError(resetRequestErrorMessage(resetError))
        if (resetError.status === 429 || resetError.code === 'over_email_send_rate_limit') setRemaining(60)
        return
      }
      setMessage('Om adressen finns registrerad skickas en återställningslänk. Kontrollera även skräpposten.')
      setRemaining(60)
    } catch {
      setError('Mejltjänsten kunde inte nås. Kontrollera anslutningen och försök igen.')
    } finally {
      captcha.reset()
      busy.current = false
      setLoading(false)
    }
  }

  const updatePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    if (busy.current) return
    setError('')
    if (password.length < 8) { setError('Lösenordet måste vara minst åtta tecken.'); return }
    if (password !== confirmPassword) { setError('Lösenorden matchar inte.'); return }
    if (!activeUserId.current) { setMode('request'); setError(expiredLinkMessage); return }
    const userId = activeUserId.current
    busy.current = true
    setLoading(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (activeUserId.current !== userId) return
      if (updateError) {
        setError(passwordUpdateErrorMessage(updateError))
        if (expiredRecoverySession(updateError)) {
          setPassword('')
          setConfirmPassword('')
          setMode('request')
        }
        return
      }
      setPassword('')
      setConfirmPassword('')
      setMode('success')
    } catch {
      if (activeUserId.current === userId) setError('Lösenordet kunde inte sparas. Kontrollera anslutningen och försök igen.')
    } finally {
      busy.current = false
      setLoading(false)
    }
  }

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="updro-auth-main">
        <div className="updro-auth-layout">
          <aside className="updro-auth-aside">
            <h2>Tillbaka till din arbetsyta.</h2>
            <p>Återställ lösenordet och fortsätt med dina uppdrag, offerter och samtal.</p>
          </aside>
          <div className="updro-auth-panel">
            <h1 className="font-display text-3xl font-bold">Återställ lösenord</h1>
            {mode === 'checking' ? <p role="status" className="mt-4 text-muted-foreground">Kontrollerar din länk…</p> : mode === 'success' ? (
              <div className="mt-4">
                <p role="status">Ditt lösenord är uppdaterat.</p>
                <Button asChild className="mt-6 w-full rounded-full"><Link to="/logga-in">Fortsätt till mitt konto</Link></Button>
              </div>
            ) : (
              <>
                <p className="mt-2 mb-6 text-muted-foreground">
                  {mode === 'update' ? 'Välj ett nytt lösenord för ditt Updro-konto.' : 'Ange din e-postadress så skickar vi en återställningslänk.'}
                </p>
                {mode === 'update' ? (
                  <form onSubmit={updatePassword} className="space-y-4">
                    {accountEmail && <p className="break-all text-sm">Konto: <strong>{accountEmail}</strong></p>}
                    <div>
                      <Label htmlFor="new-password">Nytt lösenord</Label>
                      <PasswordInput id="new-password" autoComplete="new-password" minLength={8} required disabled={loading} value={password} onChange={event => setPassword(event.target.value)} aria-describedby="new-password-help" />
                      <p id="new-password-help" className="mt-1 text-xs text-muted-foreground">Minst åtta tecken. Välj ett lösenord du inte använder någon annanstans.</p>
                    </div>
                    <div>
                      <Label htmlFor="confirm-password">Bekräfta lösenord</Label>
                      <PasswordInput id="confirm-password" autoComplete="new-password" minLength={8} required disabled={loading} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full rounded-full py-5">
                      {loading && <Loader2 aria-hidden="true" className="h-4 w-4 mr-2 animate-spin" />}
                      {loading ? 'Sparar lösenord…' : 'Spara nytt lösenord'}
                    </Button>
                    <Button type="button" variant="link" disabled={loading} className="h-auto min-h-11 w-full whitespace-normal" onClick={() => { setMode('request'); setError(''); setPassword(''); setConfirmPassword('') }}>
                      Begär länk för en annan e-postadress
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={requestReset} className="space-y-4">
                    <div>
                      <Label htmlFor="reset-email">E-post</Label>
                      <div className="relative mt-1">
                        <Mail aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input id="reset-email" type="email" autoComplete="email" maxLength={254} required disabled={loading} value={email} onChange={event => setEmail(event.target.value)} className="pl-10 rounded-xl" placeholder="din@email.se" />
                      </div>
                    </div>
                    {captcha.field}
                    <Button type="submit" disabled={loading || remaining > 0 || captcha.missing} className="w-full rounded-full py-5">
                      {loading && <Loader2 aria-hidden="true" className="h-4 w-4 mr-2 animate-spin" />}
                      {loading ? 'Skickar…' : remaining > 0 ? `Skicka igen om ${remaining} s` : 'Skicka återställningslänk'}
                    </Button>
                  </form>
                )}
                {error && <p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
                {message && <p role="status" className="mt-4 rounded-xl border bg-muted/30 p-3 text-sm">{message}</p>}
              </>
            )}
            <p className="mt-6 text-center text-sm"><Link to="/logga-in" className="text-primary underline underline-offset-4">Tillbaka till inloggningen</Link></p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
