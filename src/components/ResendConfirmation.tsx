import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { confirmationErrorMessage } from '@/lib/authMessages'
import { captchaOptions } from '@/lib/authCaptcha'
import { Button } from '@/components/ui/button'
import { useAuthCaptcha, type AuthCaptcha } from '@/hooks/useAuthCaptcha'

/** Pass the form's captcha to share its widget; otherwise this renders its own when CAPTCHA is on. */
export default function ResendConfirmation({ email, captcha }: { email: string; captcha?: AuthCaptcha }) {
  const ownCaptcha = useAuthCaptcha('resend')
  const activeCaptcha = captcha ?? ownCaptcha
  const [sending, setSending] = useState(false)
  const [remaining, setRemaining] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const busy = useRef(false)
  const normalizedEmail = email.trim().toLowerCase()
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)

  useEffect(() => {
    if (remaining <= 0) return
    const timer = window.setTimeout(() => setRemaining(value => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [remaining])

  const resend = async () => {
    if (!validEmail || busy.current || remaining > 0 || activeCaptcha.missing) return
    busy.current = true
    setSending(true)
    setMessage('')
    setError('')
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: normalizedEmail,
        options: {
          emailRedirectTo: 'https://updro.se/logga-in?confirmed=true',
          ...captchaOptions(activeCaptcha.token),
        },
      })
      if (resendError) {
        setError(confirmationErrorMessage(resendError))
        if (resendError.status === 429 || resendError.code === 'over_email_send_rate_limit') setRemaining(60)
        return
      }
      setMessage('Om adressen har ett konto som väntar på bekräftelse skickas ett nytt mejl. Kontrollera även skräpposten.')
      setRemaining(60)
    } catch {
      setError('Mejltjänsten kunde inte nås. Kontrollera anslutningen och försök igen.')
    } finally {
      activeCaptcha.reset()
      busy.current = false
      setSending(false)
    }
  }

  return (
    <div className="mt-5 rounded-xl border bg-muted/30 p-4 text-sm">
      <p className="font-medium">Saknar du bekräftelsemejlet?</p>
      <p className="mt-1 text-muted-foreground">Ange din e-postadress i fältet ovan och begär ett nytt mejl.</p>
      {!captcha && ownCaptcha.field && <div className="mt-3">{ownCaptcha.field}</div>}
      <Button type="button" variant="outline" className="mt-3 h-auto min-h-10 whitespace-normal" onClick={resend} disabled={!validEmail || sending || remaining > 0 || activeCaptcha.missing}>
        {sending ? 'Skickar...' : remaining > 0 ? `Skicka igen om ${remaining} s` : 'Skicka bekräftelse igen'}
      </Button>
      {message && <p role="status" className="mt-3">{message}</p>}
      {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
    </div>
  )
}
