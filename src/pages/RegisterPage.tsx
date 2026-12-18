import PasswordInput from '@/components/PasswordInput'
import { privatePageMeta } from '@/lib/privateSeo'
import ResendConfirmation from '@/components/ResendConfirmation'
import { useAuthCaptcha } from '@/hooks/useAuthCaptcha'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Building2, User } from 'lucide-react'
import { toast } from 'sonner'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { trackSignUp } from '@/lib/analytics'
import { setSEOMeta } from '@/lib/seoHelpers'

const RegisterPage = () => {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const prefilledEmail = searchParams.get('email')?.trim().toLowerCase() || ''
  const linkedProject = searchParams.get('project') || ''
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)
  const [registrationError, setRegistrationError] = useState('')
  const captcha = useAuthCaptcha('signup')
  const [form, setForm] = useState({
    full_name: '',
    email: prefilledEmail,
    password: '',
    acceptedTerms: false,
    newsletter: false,
  })

  useEffect(() => {
    setSEOMeta(privatePageMeta('/registrera'))
  }, [])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting.current || captcha.missing) return
    if (!form.acceptedTerms) {
      toast.error('Du måste godkänna villkoren.')
      return
    }

    const email = form.email.trim().toLowerCase()
    setRegistrationError('')
    setLoading(true)
    submitting.current = true
    try {
      const { error } = await signUp({
        email,
        password: form.password,
        role: 'buyer',
        full_name: form.full_name.trim(),
        captcha_token: captcha.token || undefined,
      })

      if (error) {
        setRegistrationError(error.message || 'Registreringen kunde inte slutföras.')
        return
      }

      if (form.newsletter) {
        try {
          const { error: newsletterError } = await supabase
            .from('newsletter_subscribers')
            .insert({ email, source: 'buyer_registration' })
          if (newsletterError && newsletterError.code !== '23505') throw newsletterError
        } catch {
          toast.info('Kontot är skapat, men prenumerationen på nyhetsbrevet kunde inte bekräftas.')
        }
      }

      try { trackSignUp('buyer') } catch { /* The account is already created. */ }
      toast.success('Konto skapat! Kolla din inkorg (och skräpposten) för att bekräfta din e-post.', {
        duration: 8000,
      })
      navigate(`/logga-in?${new URLSearchParams({ email, check_email: 'true' })}`)
    } catch {
      setRegistrationError('Registreringstjänsten kunde inte nås. Dina uppgifter finns kvar här. Kontrollera anslutningen och försök igen.')
    } finally {
      captcha.reset()
      submitting.current = false
      setLoading(false)
    }
  }

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="updro-auth-main">
        <div className="updro-auth-panel">
          <div className="mb-8">
            <h1 className="font-display text-3xl font-bold">Skapa gratis konto</h1>
            <p className="text-muted-foreground mt-2">Följ dina uppdrag och offerter på ett ställe.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <div className="bg-card rounded-2xl border-2 border-primary p-5 text-center" aria-current="true">
              <User className="h-8 w-8 mx-auto mb-2 text-primary" />
              <h2 className="font-display font-semibold text-sm">Beställare</h2>
              <p className="text-xs text-muted-foreground mt-1">Publicera uppdrag gratis</p>
            </div>
            <Link to="/registrera/byra" className="bg-card rounded-2xl border p-5 text-center hover:border-primary transition-colors">
              <Building2 className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
              <h2 className="font-display font-semibold text-sm">Byrå</h2>
              <p className="text-xs text-muted-foreground mt-1">Få 5 gratis leads</p>
            </Link>
          </div>

          {linkedProject && (
            <div className="mb-4 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
              <p className="font-semibold text-primary">Följ ditt uppdrag</p>
              <p className="text-muted-foreground mt-1">Använd samma e-postadress som du angav när du publicerade uppdraget. Uppdraget kopplas efter att du har bekräftat e-postadressen och loggat in.</p>
            </div>
          )}

          <div className="bg-card">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="buyer-name">Namn *</Label>
                <Input id="buyer-name" autoComplete="name" maxLength={120} value={form.full_name} onChange={event => setForm(prev => ({ ...prev, full_name: event.target.value }))} className="rounded-xl mt-1" required />
              </div>
              <div>
                <Label htmlFor="buyer-email">E-post *</Label>
                <Input id="buyer-email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))} className="rounded-xl mt-1" required />
              </div>
              <div>
                <Label htmlFor="buyer-password">Lösenord *</Label>
                <PasswordInput id="buyer-password" autoComplete="new-password" value={form.password} onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))} minLength={8} required />
                <p className="mt-1 text-xs text-muted-foreground">Minst åtta tecken.</p>
              </div>

              <div className="flex items-start gap-2 pt-2">
                <Checkbox id="buyer-terms" checked={form.acceptedTerms} onCheckedChange={value => setForm(prev => ({ ...prev, acceptedTerms: value === true }))} />
                <label htmlFor="buyer-terms" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                  Jag godkänner <Link to="/villkor" className="text-primary hover:underline">villkoren</Link> och{' '}
                  <Link to="/integritetspolicy" className="text-primary hover:underline">integritetspolicyn</Link> *
                </label>
              </div>

              <div className="flex items-start gap-2">
                <Checkbox id="buyer-newsletter" checked={form.newsletter} onCheckedChange={value => setForm(prev => ({ ...prev, newsletter: value === true }))} />
                <label htmlFor="buyer-newsletter" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                  Ja, jag vill ta emot nyheter och tips via e-post
                </label>
              </div>

              {captcha.field}

              <Button type="submit" disabled={loading || captcha.missing} className="w-full rounded-full py-5">
                {loading ? 'Skapar konto...' : 'Skapa beställarkonto'}
              </Button>
            </form>
            {registrationError && <div className="mt-4"><p role="alert" className="text-sm text-destructive">{registrationError}</p><ResendConfirmation email={form.email} captcha={captcha} /></div>}
          </div>

          <p className="text-center text-sm text-muted-foreground mt-6">
            Har du konto? <Link to="/logga-in" className="text-primary hover:underline font-medium">Logga in</Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default RegisterPage
