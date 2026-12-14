import PasswordInput from '@/components/PasswordInput'
import { privatePageMeta } from '@/lib/privateSeo'
import ResendConfirmation from '@/components/ResendConfirmation'
import { useAuthCaptcha } from '@/hooks/useAuthCaptcha'
import { categoryLabel } from '@/lib/constants'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { trackAgencySignupStarted, trackSignUp, trackCampaignCodeApplied } from '@/lib/analytics'
import { normalizeCampaignCode, normalizeReferralCode } from '@/lib/campaign'
import { CATEGORIES, TRIAL_DAYS, TRIAL_LEADS } from '@/lib/constants'
import { setSEOMeta } from '@/lib/seoHelpers'

const RegisterSupplierPage = () => {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const presetCampaignCode = normalizeCampaignCode(searchParams.get('kod'))
  const referralCode = normalizeReferralCode(searchParams.get('ref'))
  const [loading, setLoading] = useState(false)
  const submitting = useRef(false)
  const [registrationError, setRegistrationError] = useState('')
  const captcha = useAuthCaptcha('signup')
  const [form, setForm] = useState({
    company_name: '',
    full_name: '',
    email: '',
    password: '',
    phone: '',
    org_number: '',
    campaign_code: presetCampaignCode,
    categories: [] as string[],
    accepted: false,
    newsletter: false,
  })

  useEffect(() => {
    setSEOMeta(privatePageMeta('/registrera/byra'))
    trackAgencySignupStarted()
  }, [])

  const toggleCategory = (category: string) => {
    setForm(prev => ({
      ...prev,
      categories: prev.categories.includes(category)
        ? prev.categories.filter(item => item !== category)
        : [...prev.categories, category],
    }))
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (submitting.current || captcha.missing) return
    if (!form.accepted) {
      toast.error('Du måste godkänna villkoren.')
      return
    }
    if (form.categories.length === 0) {
      toast.error('Välj minst en kategori.')
      return
    }

    const email = form.email.trim().toLowerCase()
    const campaignCode = normalizeCampaignCode(form.campaign_code)
    setRegistrationError('')
    setLoading(true)
    submitting.current = true
    try {
      const { error, campaign, campaignInvalid, referralApplied } = await signUp({
        email,
        password: form.password,
        role: 'supplier',
        full_name: form.full_name.trim(),
        company_name: form.company_name.trim(),
        phone: form.phone.trim() || undefined,
        categories: form.categories,
        org_number: form.org_number.trim() || undefined,
        campaign_code: campaignCode || undefined,
        referral_code: referralCode || undefined,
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
            .insert({ email, source: 'supplier_registration' })
          if (newsletterError && newsletterError.code !== '23505') throw newsletterError
        } catch {
          toast.info('Kontot är skapat, men prenumerationen på nyhetsbrevet kunde inte bekräftas.')
        }
      }

      try { trackSignUp('supplier') } catch { /* The account is already created. */ }
      if (campaign) {
        try { trackCampaignCodeApplied() } catch { /* Analytics must not block confirmation. */ }
        toast.success(`Kampanjkod ${campaign.code} aktiverad: ${campaign.trialDays} dagar gratis och ${campaign.leadCredits} leads!`, {
          duration: 10000,
        })
      } else if (campaignInvalid) {
        toast.error('Kampanjkoden var ogiltig eller förbrukad – du fick standardvillkoren i stället.', {
          duration: 8000,
        })
      } else if (referralApplied) {
        toast.success('Värvningskoden är registrerad. Extra leads läggs till när du har bekräftat din e-post.', {
          duration: 8000,
        })
      }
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
        <div className="updro-auth-layout lg:items-start">
          <div className="updro-auth-panel lg:col-start-2 lg:row-start-1">
            <h1 className="font-display text-3xl font-semibold">Skapa byråkonto</h1>
            <p className="mt-2 mb-6 text-muted-foreground">Fyll i företagsuppgifterna och välj vad ni arbetar med. Under provperioden på {TRIAL_DAYS} dagar kan ni låsa upp {TRIAL_LEADS} uppdrag gratis.</p>

            {presetCampaignCode && (
              <div className="mb-6 rounded-xl border-2 border-accent bg-accent/10 p-4 flex items-start gap-3">
                <Sparkles className="h-5 w-5 text-accent shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm">Kampanjkod {presetCampaignCode} är ifylld</p>
                  <p className="text-xs text-muted-foreground">Om koden är giltig aktiveras utökade villkor automatiskt när kontot skapas.</p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="supplier-company">Byrånamn *</Label>
                  <Input id="supplier-company" autoComplete="organization" maxLength={160} value={form.company_name} onChange={event => setForm(prev => ({ ...prev, company_name: event.target.value }))} className="rounded-xl mt-1" required />
                </div>
                <div>
                  <Label htmlFor="supplier-name">Ditt namn *</Label>
                  <Input id="supplier-name" autoComplete="name" maxLength={120} value={form.full_name} onChange={event => setForm(prev => ({ ...prev, full_name: event.target.value }))} className="rounded-xl mt-1" required />
                </div>
              </div>

              <div>
                <Label htmlFor="supplier-email">E-post *</Label>
                <Input id="supplier-email" type="email" autoComplete="email" maxLength={254} value={form.email} onChange={event => setForm(prev => ({ ...prev, email: event.target.value }))} className="rounded-xl mt-1" required />
              </div>
              <div>
                <Label htmlFor="supplier-password">Lösenord *</Label>
                <PasswordInput id="supplier-password" autoComplete="new-password" value={form.password} onChange={event => setForm(prev => ({ ...prev, password: event.target.value }))} minLength={8} required />
                <p className="mt-1 text-xs text-muted-foreground">Minst åtta tecken.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="supplier-phone">Telefon</Label>
                  <Input id="supplier-phone" type="tel" autoComplete="tel" maxLength={40} value={form.phone} onChange={event => setForm(prev => ({ ...prev, phone: event.target.value }))} className="rounded-xl mt-1" />
                </div>
                <div>
                  <Label htmlFor="supplier-org">Org-nummer</Label>
                  <Input id="supplier-org" maxLength={32} value={form.org_number} onChange={event => setForm(prev => ({ ...prev, org_number: event.target.value }))} placeholder="XXXXXX-XXXX" className="rounded-xl mt-1" />
                </div>
              </div>

              <div>
                <Label htmlFor="supplier-campaign">Kampanjkod (valfri)</Label>
                <Input id="supplier-campaign" maxLength={32} value={form.campaign_code} onChange={event => setForm(prev => ({ ...prev, campaign_code: event.target.value }))} placeholder="T.ex. GRUNDARE" className="rounded-xl mt-1 uppercase" />
                <p className="mt-1 text-xs text-muted-foreground">Har du fått en kod av oss? Den aktiverar utökade villkor direkt.</p>
              </div>

              <div>
                <Label>Kategorier (välj minst en) *</Label>
                <div className="flex flex-wrap gap-2 mt-2">
                  {CATEGORIES.map(category => {
                    const selected = form.categories.includes(category)
                    return (
                      <button key={category} type="button" aria-pressed={selected} onClick={() => toggleCategory(category)} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all ${selected ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground/70 border-border hover:border-primary/50'}`}>

                        {categoryLabel(category)}
                        {selected && <Check className="h-3 w-3" />}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex items-start gap-2 pt-2">
                <Checkbox id="supplier-terms" checked={form.accepted} onCheckedChange={value => setForm(prev => ({ ...prev, accepted: value === true }))} />
                <label htmlFor="supplier-terms" className="text-xs text-muted-foreground leading-tight cursor-pointer">
                  Jag godkänner <Link to="/villkor" className="text-primary hover:underline">villkoren</Link> och{' '}
                  <Link to="/integritetspolicy" className="text-primary hover:underline">integritetspolicyn</Link> *
                </label>
              </div>
              <div className="flex items-start gap-2">
                <Checkbox id="supplier-newsletter" checked={form.newsletter} onCheckedChange={value => setForm(prev => ({ ...prev, newsletter: value === true }))} />
                <label htmlFor="supplier-newsletter" className="text-xs text-muted-foreground leading-tight cursor-pointer">Ja, jag vill ta emot nyheter och tips via e-post</label>
              </div>

              {captcha.field}

              <Button type="submit" disabled={loading || captcha.missing} className="w-full rounded-full py-6 text-base font-semibold">
                {loading ? 'Skapar konto...' : 'Skapa byråkonto'}
              </Button>
            </form>
            {registrationError && <div className="mt-4"><p role="alert" className="text-sm text-destructive">{registrationError}</p><ResendConfirmation email={form.email} captcha={captcha} /></div>}

            <p className="text-center text-sm text-muted-foreground mt-5">Har ni redan konto? <Link to="/logga-in" className="text-primary hover:underline font-medium">Logga in</Link></p>
          </div>
          <aside className="rounded-2xl bg-brand-dark p-7 text-white lg:col-start-1 lg:row-start-1 lg:p-10">
            <h2 className="font-display text-3xl font-medium leading-tight">Välj uppdrag som passar er byrå.</h2>
            <p className="mt-5 leading-relaxed text-white/80">Se kundens behov, budget och tidsplan innan ni låser upp kontaktuppgifterna. Högst tre byråer kan lämna offert på samma uppdrag.</p>
            <Link to="/for-byraer" className="mt-6 inline-flex min-h-11 items-center text-white underline underline-offset-4">Så fungerar Updro för byråer</Link>
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default RegisterSupplierPage
