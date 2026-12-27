import { categoryLabel } from '@/lib/constants'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from '@/lib/router-compat'
import { ArrowLeft, ArrowRight, Building2, Check, CheckCircle2, History, Loader2, Sparkles, User, Wand2, Code2, Search, ShoppingCart, Megaphone, Palette, Smartphone, Monitor, Camera, ChartNoAxesCombined, Bot, Wrench, Globe, PenTool, Newspaper, Rocket, Target, type LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import BuyerConfidence from '@/components/BuyerConfidence'
import BriefPriceGuide from '@/components/project/BriefPriceGuide'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/hooks/useAuth'
import { trackClick } from '@/hooks/usePageTracking'
import { supabase } from '@/integrations/supabase/client'
import { trackCategorySelected, trackLeadStarted, trackLeadSubmitted, trackOnceInSession, trackUppdragDetailsCompleted } from '@/lib/analytics'
import { attributionPayload, getStoredAttribution } from '@/lib/attribution'
import { clientTipTouch, parseClientTipCode } from '@/lib/clientTip'
import { sanitizePrefill } from '@/lib/prefill'
import { setSEOMeta } from '@/lib/seoHelpers'
import { PAGE_META } from '@/lib/pageMeta'
import { ROLE_HOME } from '@/lib/authRedirect'
import { readBrowserStorage, writeBrowserStorage } from '@/lib/browserStorage'
import { clearProjectDraft, readProjectDraft, saveProjectDraft } from '@/lib/projectDrafts'
import { descriptionHelpMessage, PROJECT_DESCRIPTION_EXAMPLE, resolveWizardBudget, resolveWizardCategory } from '@/lib/wizardPrefill'
import type { Json } from '@/integrations/supabase/types'
import { BUDGET_OPTIONS, CATEGORIES, START_TIME_OPTIONS } from '@/lib/constants'
import type { BudgetRange, Category, StartTime } from '@/types'

const inferTitle = (description: string) => {
  const text = description.trim().replace(/\s+/g, ' ')
  const firstSentence = text.split(/[.!?]/)[0]?.trim() || text
  return firstSentence.length > 80 ? `${firstSentence.slice(0, 77)}...` : firstSentence
}

const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
// Keyed by stored category value so the icon cannot drift when categories are added or reordered.
const CATEGORY_ICON_COMPONENTS: Record<Category, LucideIcon> = {
  'Webbutveckling': Globe,
  'E-handel': ShoppingCart,
  'Digital marknadsföring': ChartNoAxesCombined,
  'SEO': Search,
  'Grafisk design/UX': Palette,
  'UX/Webbdesign': PenTool,
  'App-utveckling': Smartphone,
  'Mjukvaruutveckling': Code2,
  'AI-utveckling': Bot,
  'IT-konsult': Monitor,
  'Underhåll/IT Support': Wrench,
  'Sociala medier': Megaphone,
  'Video & foto': Camera,
  'Varumärke & PR': Newspaper,
  'Affärsutveckling': Rocket,
  'Google Ads': Target,
}
const SUBMISSION_KEY = 'updro:last_guest_lead_submission'
const RECEIPT_KEY = 'updro:project-receipt:'

const ProjectWizardV2 = () => {
  const { user, isAuthenticated, profile, loading: accountLoading } = useAuth()
  const navigate = useNavigate()
  const { pathname, search, hash, state: locationState, key } = useLocation()
  const state = locationState as { projectBrief?: unknown; receipt?: { projectId?: unknown } } | null
  const { kategori: pathKategori } = useParams<{ kategori: string }>()
  const [searchParams] = useSearchParams()
  // Sanitera förifyllnadstexten – annonslänkar kan innehålla olösta platshållare ({keyword} m.m.)
  const prefill = sanitizePrefill(searchParams.get('beskrivning'))
  const heroBrief = typeof state?.projectBrief === 'string' ? state.projectBrief.slice(0, 5000) : ''
  const tipCode = parseClientTipCode(searchParams.get('tips'))
  const initialDescription = heroBrief || prefill.text.slice(0, 5000)
  const initialCategory = resolveWizardCategory(pathKategori, searchParams.get('kategori'))
  // A price tool may send the budget its estimate points to. Without one the buyer starts on "Vet ej".
  const prefilledBudget = heroBrief ? '' : resolveWizardBudget(searchParams.get('budget'))
  const initialBudget: BudgetRange = prefilledBudget || 'unknown'
  const initialTitle = !heroBrief && prefill.hadPlaceholder ? '' : inferTitle(initialDescription)
  const draftSource = heroBrief ? 'home:' + key : prefill.text ? JSON.stringify([initialCategory, initialDescription]) : undefined

  const [restoredDraft, setRestoredDraft] = useState(() => readProjectDraft(Date.now(), draftSource))
  const startingCategory = draftSource && restoredDraft ? restoredDraft.category : initialCategory || restoredDraft?.category || ''
  const startingDescription = restoredDraft?.description ?? initialDescription
  const [receipt] = useState(() => {
    if (typeof state?.receipt?.projectId === 'string') return state.receipt as { projectId: string; emailSent: boolean }
    // A hosting redirect on reload may strip router state. Only restore a receipt saved in this tab.
    const id = /^#mottaget-([a-zA-Z0-9_-]{1,100})$/.exec(hash)?.[1]
    const delivery = id && readBrowserStorage('sessionStorage', RECEIPT_KEY + id)
    return delivery === 'sent' || delivery === 'saved' ? { projectId: id, emailSent: delivery === 'sent' } : null
  })
  const [step, setStep] = useState(() => {
    if (receipt) return 4
    return heroBrief && startingCategory && startingDescription.trim().length >= 10 ? 2 : 1
  })
  const [loading, setLoading] = useState(false)
  const [aiLoading, setAiLoading] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState('')
  const [emailTouched, setEmailTouched] = useState(false)
  const [website, setWebsite] = useState('')
  const [confirmationEmailSent, setConfirmationEmailSent] = useState(receipt?.emailSent ?? false)
  const [submittedProjectId, setSubmittedProjectId] = useState(receipt?.projectId || '')
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const previousStep = useRef(heroBrief ? 0 : step)
  const recordedBriefStep = useRef(false)
  const submissionInFlight = useRef(false)
  const lastSubmissionAt = useRef(0)
  const [submissionError, setSubmissionError] = useState('')
  const [form, setForm] = useState({
    // A category in the URL reflects the CTA the visitor just clicked.
    category: startingCategory as Category | '',
    title: restoredDraft?.title ?? initialTitle,
    description: startingDescription,
    budget_range: restoredDraft?.budget_range ?? initialBudget,
    start_time: restoredDraft?.start_time ?? 'flexible' as StartTime,
    is_company: restoredDraft?.is_company ?? true,
    company_name: '',
    full_name: '',
    email: '',
    phone: '',
    newsletter_opt_in: false,
  })

  useEffect(() => {
    const page = pathname === '/publicera/webbutveckling' ? PAGE_META.publishWebsite : PAGE_META.publish
    setSEOMeta({
      title: page.title,
      description: page.description,
      canonical: `https://updro.se${pathname}`,
      // The same form with another category chosen. Search visitors should reach the service page instead.
      noindex: pathname !== '/publicera' && pathname !== '/publicera/webbutveckling',
      follow: true,
    })
  }, [pathname])

  // In-app links keep the previous page's scroll position, which on a phone opened the form at the help box or footer.
  // Start at the top like the content pages do. A hash (receipt or help anchor) keeps its own position.
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
    // Only on arrival: later step changes move focus to the step heading instead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fire `lead_landing_viewed` at most once per session when the wizard opens.
  useEffect(() => {
    trackOnceInSession('lead_landing_viewed', () => {
      trackClick('lead_landing_viewed', 'Publicera-formuläret öppnat', {
        attribution: getStoredAttribution(),
      })
    })
  }, [])

  const totalSteps = 3

  // Keep the unsent brief on this device. Untouched URL prefill is not a draft.
  const draftChanged = Boolean(restoredDraft || heroBrief) || form.description !== initialDescription
    || form.title !== initialTitle || form.category !== initialCategory || form.budget_range !== initialBudget
    || form.start_time !== 'flexible' || !form.is_company
  useEffect(() => {
    if (step > totalSteps || !draftChanged) return
    saveProjectDraft({
      title: form.title,
      description: form.description,
      category: form.category,
      budget_range: form.budget_range,
      start_time: form.start_time,
      is_company: form.is_company,
    }, Date.now(), draftSource)
  }, [step, draftChanged, draftSource, form.title, form.description, form.category, form.budget_range, form.start_time, form.is_company])

  const discardDraft = () => {
    clearProjectDraft()
    if (heroBrief) navigate(pathname + search, { replace: true, state: null })
    setRestoredDraft(null)
    setAiSuggestion('')
    setForm(previous => ({
      ...previous,
      category: initialCategory as Category | '',
      title: heroBrief ? '' : initialTitle,
      description: heroBrief ? '' : initialDescription,
      budget_range: initialBudget,
      start_time: 'flexible' as StartTime,
      is_company: true,
    }))
  }
  useEffect(() => {
    if (previousStep.current === step) return
    previousStep.current = step
    stepHeading.current?.focus({ preventScroll: true })
    stepHeading.current?.scrollIntoView?.({ block: 'start', behavior: 'instant' })
  }, [step])

  const descriptionLength = form.description.trim().length
  const descriptionReady = descriptionLength >= 10
  const detailsReady = Boolean(form.category && form.budget_range && form.start_time)
  const contactReady = isAuthenticated || validEmail(form.email)
  const canReview = descriptionReady && detailsReady && contactReady
  const wrongAccountRole = isAuthenticated && profile && profile.role !== 'buyer'
  const canSubmit = canReview && !accountLoading && (!isAuthenticated || profile?.role === 'buyer')

  const improveDescription = async () => {
    if (!form.category || form.description.trim().length < 10 || aiLoading) return
    setAiLoading(true)
    try {
      const { data, error } = await supabase.functions.invoke('improve-description', {
        body: { title: form.title, category: form.category, description: form.description },
      })
      if (error) throw error
      if (!data?.improved) throw new Error(data?.error || 'Kunde inte förbättra beskrivningen.')
      setAiSuggestion(String(data.improved).slice(0, 5000))
    } catch (error: any) {
      console.error(error)
      toast.error(error?.message || 'Kunde inte förbättra beskrivningen just nu.')
    } finally {
      setAiLoading(false)
    }
  }

  const goToDetails = () => {
    if (!descriptionReady) {
      toast.error(`Skriv minst ${10 - descriptionLength} tecken till.`)
      return
    }
    if (!form.category) {
      toast.error('Välj en kategori.')
      return
    }
    setStep(2)
  }

  useEffect(() => {
    if (step !== 2 || recordedBriefStep.current) return
    recordedBriefStep.current = true
    trackOnceInSession('lead_started', () => trackLeadStarted('project_wizard'))
    trackOnceInSession('lead_step_completed:1', () => {
      trackClick('lead_step_completed', 'Projektbeskrivning klar', { step: 1 })
    })
    trackUppdragDetailsCompleted({ category: form.category, budgetRange: form.budget_range || undefined })
  }, [step, form.category, form.budget_range])

  const submitBlockReason = (() => {
    if (accountLoading) return 'Kontrollerar ditt konto innan uppdraget kan skickas.'
    if (wrongAccountRole) return 'Använd ett beställarkonto för att publicera uppdraget.'
    if (isAuthenticated && !profile) return 'Ditt konto kunde inte kontrolleras. Öppna din arbetsyta och försök igen.'
    const missing: string[] = []
    if (!form.category) missing.push('kategori')
    if (!form.budget_range) missing.push('budget')
    if (!form.start_time) missing.push('önskad start')
    if (!isAuthenticated) {
      if (!validEmail(form.email)) missing.push('giltig e-post')
    }
    return missing.length ? `Fyll i ${missing.join(', ')} för att skicka.` : ''
  })()

  function confirmSubmission(id: string, emailSent: boolean, userType: 'guest' | 'buyer') {
    clearProjectDraft()
    setConfirmationEmailSent(emailSent)
    setSubmittedProjectId(id)
    setStep(4)
    writeBrowserStorage('sessionStorage', RECEIPT_KEY + id, emailSent ? 'sent' : 'saved')
    navigate(pathname + search + '#mottaget-' + encodeURIComponent(id), { replace: true, state: { receipt: { projectId: id, emailSent, entryKey: key } } })
    try {
      trackLeadSubmitted({ source: 'publicera', category: form.category, userType, budgetRange: form.budget_range })
      trackClick('lead_submitted', userType === 'guest' ? 'Skicka uppdrag gratis' : 'Skicka in uppdrag', { category: form.category, user_type: userType })
    } catch { /* The project has already been saved. */ }
  }

  const publish = async () => {
    if (submissionInFlight.current || step !== 3) return
    if (!canSubmit) {
      toast.error(submitBlockReason || 'Fyll i alla obligatoriska fält.')
      return
    }

    const description = form.description.trim()
    const title = form.title.trim().length >= 5
      ? form.title.trim()
      : inferTitle(description) || `${form.category} – nytt uppdrag`
    setLoading(true)
    submissionInFlight.current = true
    setSubmissionError('')

    try {
      const attribution = getStoredAttribution()
      const tip = clientTipTouch(tipCode)
      if (isAuthenticated && user?.id) {
        const { data: inserted, error } = await supabase.from('projects').insert({
          buyer_id: user.id,
          title,
          description,
          category: form.category as string,
          budget_range: form.budget_range as string,
          start_time: form.start_time as string,
          is_company: form.is_company,
          status: 'pending',
        }).select('id').maybeSingle()
        if (error) throw error
        if (!inserted?.id) throw new Error('Vi kunde inte bekräfta att uppdraget sparades. Försök igen eller kontakta support.')
        const newProjectId = inserted.id
        confirmSubmission(newProjectId, false, 'buyer')
        const extras = await Promise.allSettled([
          attribution.first || attribution.latest || tip ? supabase.rpc('save_project_attribution', {
            p_project_id: newProjectId,
            p_first: (attribution.first ?? null) as unknown as Json,
            p_latest: (tip ?? attribution.latest ?? null) as unknown as Json,
          }) : null,
          form.newsletter_opt_in && user.email ? supabase.from('newsletter_subscribers')
            .insert({ email: user.email.toLowerCase(), source: 'publicera' }) : null,
        ])
        const newsletter = extras[1]
        if (newsletter.status === 'rejected' || (newsletter.value?.error && newsletter.value.error.code !== '23505')) {
          toast.info('Uppdraget är sparat. Prenumerationen på nyhetsbrevet kunde inte bekräftas.')
        }
        return
      }

      const email = form.email.trim().toLowerCase()
      const lastSubmission = Math.max(lastSubmissionAt.current, Number(readBrowserStorage('localStorage', SUBMISSION_KEY) || 0) || 0)
      if (Date.now() - lastSubmission < 45_000) throw new Error('Vänta en liten stund innan du skickar ett nytt uppdrag.')

      const { data, error } = await supabase.functions.invoke('submit-guest-lead', {
        body: {
          website,
          email,
          full_name: form.full_name.trim(),
          company_name: form.is_company ? form.company_name.trim() : '',
          phone: form.phone.trim(),
          title,
          description,
          category: form.category,
          budget_range: form.budget_range,
          start_time: form.start_time,
          is_company: form.is_company,
          newsletter_opt_in: form.newsletter_opt_in,
          ...attributionPayload(attribution),
          ...(tip ? { latest_touch: tip } : {}),
        },
      })
      if (error || data?.error) {
        const response = error?.context as Response | undefined
        const details = response && response.status >= 400 && response.status < 500
          ? await response.clone().json().catch(() => null) : null
        const message = data?.error || details?.error || (response ? null : error?.message)
        throw new Error(typeof message === 'string' ? message : 'Uppdraget kunde inte skickas just nu. Försök igen.')
      }
      if (!data?.project_id) throw new Error('Vi kunde inte bekräfta att uppdraget sparades. Försök igen eller kontakta support.')

      // The server's rate limit remains authoritative when storage is unavailable.
      lastSubmissionAt.current = Date.now()
      writeBrowserStorage('localStorage', SUBMISSION_KEY, String(lastSubmissionAt.current))
      confirmSubmission(String(data.project_id), Boolean(data.email_sent), 'guest')
    } catch (error: any) {
      console.error('Lead submission error:', error)
      const message = error?.message || 'Kunde inte skicka in uppdraget. Försök igen.'
      setSubmissionError(message)
      toast.error(message)
    } finally {
      setLoading(false)
      submissionInFlight.current = false
    }
  }

  const chooseCategory = (category: Category) => {
    setForm(previous => ({ ...previous, category }))
    trackCategorySelected(category)
  }

  const step1DisabledHint = !descriptionReady
    ? descriptionLength === 0
      ? 'Skriv några ord om vad du behöver hjälp med.'
      : `Skriv ${10 - descriptionLength} tecken till för att fortsätta.`
    : form.category
      ? ''
      : 'Välj en kategori för att fortsätta.'

  const registration = new URLSearchParams()
  if (form.email.trim()) registration.set('email', form.email.trim().toLowerCase())
  if (submittedProjectId) registration.set('project', submittedProjectId)
  const registerLink = '/registrera?' + registration.toString()

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 bg-surface-alt px-4 py-5 sm:py-10 md:py-14">
        <div className={step <= totalSteps ? 'mx-auto grid max-w-5xl gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12' : 'max-w-2xl mx-auto'}>
          <div className="min-w-0 rounded-xl border bg-card p-5 sm:p-8">
          {step <= totalSteps && (
            <>
              <div className="flex justify-between text-sm text-muted-foreground mb-3">
                <span>Steg {step} av {totalSteps}</span>
                <span>Gratis · ingen bindning</span>
              </div>
              <Progress aria-label="Steg i publiceringen" value={(step / totalSteps) * 100} className="mb-5 h-1.5 sm:mb-8" />
              {wrongAccountRole && (
                <section aria-labelledby="publication-account-title" className="mb-6 rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm">
                  <h2 id="publication-account-title" className="font-semibold">Publicera från ett beställarkonto</h2>
                  <p className="mt-2 leading-relaxed">Du är inloggad med {profile.role === 'supplier' ? 'ett byråkonto' : 'ett administratörskonto'}. Du kan fortsätta redigera din brief här. För att publicera behöver du logga ut via din arbetsyta och använda ett beställarkonto.</p>
                  <Button asChild variant="outline" className="mt-3 rounded-full"><Link to={ROLE_HOME[profile.role]}>Till min arbetsyta</Link></Button>
                </section>
              )}
            </>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h1 ref={stepHeading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl font-bold leading-tight outline-hidden">{pathname === '/publicera/webbutveckling' ? PAGE_META.publishWebsite.h1 : PAGE_META.publish.h1}</h1>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{initialCategory === 'Webbutveckling' ? 'Beskriv ditt webbprojekt.' : 'Beskriv vad du behöver hjälp med.'} Egna ord räcker.</p>
                <ul className="mt-3 space-y-1.5 text-sm">
                  {['Högst tre byråer kan lämna offert', 'Vi granskar förfrågan innan byråerna ser den', 'Gratis för dig, och du behöver inget konto'].map(point => (
                    <li key={point} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />{point}</li>
                  ))}
                </ul>
                <p className="mt-2 text-sm font-medium">I nästa steg ser du vad liknande projekt brukar kosta.</p>
                {tipCode && <p className="mt-3 rounded-xl border bg-muted/30 p-3 text-sm">En byrå har tipsat dig om Updro. När du skickar uppdraget sparar vi vilken byrå det var. Byrån får ett gratis lead om uppdraget godkänns.</p>}
                <a href="#forfragan-hjalp" className="mt-2 inline-block text-sm text-primary underline underline-offset-4 lg:hidden">Så fungerar det och kontakt</a>
              </div>
              {restoredDraft && (
                <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
                  <span className="flex items-center gap-2"><History className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />Vi har återställt ditt utkast från förra gången.</span>
                  <button type="button" onClick={discardDraft} className="min-h-11 font-medium text-primary underline underline-offset-4">Börja om</button>
                </div>
              )}
              <div>
                <Label htmlFor="project-description">Beskriv uppdraget *</Label>
                <Textarea
                  id="project-description"
                  value={form.description}
                  onChange={event => setForm(previous => ({ ...previous, description: event.target.value }))}
                  placeholder={PROJECT_DESCRIPTION_EXAMPLE}
                  maxLength={5000}
                  className="mt-1 min-h-28 rounded-xl text-base sm:min-h-36"
                  aria-describedby="project-description-help"
                  aria-invalid={descriptionLength > 0 && !descriptionReady}
                />
                <DescriptionHelp
                  length={descriptionLength}
                  message={prefilledBudget && form.description === initialDescription
                    ? 'Kalkylatorns val finns med. Lägg gärna till vad företaget gör, vad sajten ska leda till och om texter och bilder finns.'
                    : undefined}
                />
              </div>
              <fieldset>
                <legend id="category-label" className="text-sm font-medium">Kategori *</legend>
                <select
                  aria-labelledby="category-label"
                  value={form.category}
                  onChange={event => chooseCategory(event.target.value as Category)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-input bg-card px-3 text-base focus-visible:outline-ring sm:hidden"
                >
                  <option value="" disabled>Välj kategori</option>
                  {CATEGORIES.map(category => <option key={category} value={category}>{categoryLabel(category)}</option>)}
                </select>
                <div className="mt-2 hidden gap-3 sm:grid sm:grid-cols-4">
                  {CATEGORIES.map(category => (
                    <button key={category} type="button" aria-pressed={form.category === category} onClick={() => chooseCategory(category)} className={`relative flex flex-col items-center gap-1.5 min-h-11 min-w-11 p-3 rounded-xl border text-sm font-medium transition-colors ${form.category === category ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'}`}>
                      {(() => { const Icon = CATEGORY_ICON_COMPONENTS[category] || Code2; return <Icon className="h-6 w-6" aria-hidden="true" /> })()}
                      <span className="text-xs text-center">{categoryLabel(category)}</span>
                      {form.category === category && <Check className="absolute right-2 top-2 h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div>
                <Label htmlFor="project-title">Rubrik (valfritt)</Label>
                <Input id="project-title" value={form.title} onChange={event => setForm(previous => ({ ...previous, title: event.target.value }))} placeholder="Skapas automatiskt om du lämnar tomt" maxLength={100} className="rounded-xl mt-1" />
              </div>
              <div>
                <Button type="button" onClick={goToDetails} disabled={!descriptionReady || !form.category} className="w-full rounded-xl py-5">
                  Nästa <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                {step1DisabledHint && <p className="text-xs text-muted-foreground mt-2 text-center" aria-live="polite">{step1DisabledHint}</p>}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h1 ref={stepHeading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl font-bold leading-tight outline-hidden">{isAuthenticated ? 'Budget och start' : 'Budget och kontakt'}</h1>
                <p className="mt-2 text-sm text-muted-foreground">{isAuthenticated ? 'Välj budget och önskad start. Du granskar uppdraget i nästa steg.' : 'Välj budget, start och hur byråerna når dig. Du granskar allt i nästa steg.'}</p>
              </div>

              {form.category && (
                <Button type="button" variant="outline" size="sm" onClick={improveDescription} disabled={aiLoading || form.description.trim().length < 10} className="gap-1">
                  <Wand2 className="h-4 w-4" />{aiLoading ? 'Förbättrar...' : 'Förbättra beskrivningen med AI'}
                </Button>
              )}

              <p className="text-xs text-muted-foreground">AI-hjälpen är valfri och gratis. Du granskar förslaget innan det sparas i din beskrivning.</p>
              {aiSuggestion && <div className="rounded-xl border p-4 space-y-3"><Label htmlFor="ai-suggestion">Granska AI-förslaget</Label><Textarea id="ai-suggestion" value={aiSuggestion} onChange={e => setAiSuggestion(e.target.value)} maxLength={5000} className="min-h-40" /><div className="flex flex-wrap gap-2"><Button type="button" onClick={() => { setForm(previous => ({ ...previous, description: aiSuggestion })); setAiSuggestion('') }}>Använd förslaget</Button><Button type="button" variant="outline" onClick={() => setAiSuggestion('')}>Behåll min text</Button></div></div>}

              <BriefPriceGuide key={form.category} category={form.category} budget={form.budget_range} onBudget={budget => setForm(previous => ({ ...previous, budget_range: budget }))} />

              <ChoiceGrid
                label="Budget *"
                hint={prefilledBudget && form.budget_range === prefilledBudget ? 'Förvald utifrån kalkylatorns riktpris. Välj ett annat spann om er budget är en annan.' : undefined}
                options={BUDGET_OPTIONS}
                value={form.budget_range}
                onSelect={value => setForm(previous => ({ ...previous, budget_range: value as BudgetRange }))}
              />
              <ChoiceGrid label="Önskad start *" options={START_TIME_OPTIONS} value={form.start_time} onSelect={value => setForm(previous => ({ ...previous, start_time: value as StartTime }))} twoColumns />

              <div className="grid grid-cols-2 gap-3">
                <TypeButton active={form.is_company} onClick={() => setForm(previous => ({ ...previous, is_company: true }))} icon={<Building2 className="h-6 w-6" />} label="Företag" />
                <TypeButton active={!form.is_company} onClick={() => setForm(previous => ({ ...previous, is_company: false }))} icon={<User className="h-6 w-6" />} label="Privatperson" />
              </div>

              {form.is_company && (
                <div>
                  <Label htmlFor="company-name">Företagsnamn (valfritt)</Label>
                  <Input id="company-name" autoComplete="organization" maxLength={160} value={form.company_name} onChange={event => setForm(previous => ({ ...previous, company_name: event.target.value }))} className="rounded-xl mt-1" />
                </div>
              )}

              {!isAuthenticated && (
                <>
                  <div className="pt-2 border-t">
                    <h3 className="font-display text-lg font-semibold mb-1">Hur når byråerna dig?</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground mb-4">Byråer som öppnar kontaktuppgifterna till ditt uppdrag kan kontakta dig här. Telefon är valfritt. Inget lösenord eller konto krävs.</p>
                    <div className="space-y-4">
                      <Field label="Namn (valfritt)" id="full-name" value={form.full_name} onChange={value => setForm(previous => ({ ...previous, full_name: value }))} autoComplete="name" />
                      <Field label="E-post *" id="email" type="email" value={form.email} onChange={value => { setEmailTouched(true); setForm(previous => ({ ...previous, email: value })) }} error={emailTouched && !validEmail(form.email) ? 'Ange en giltig e-postadress, till exempel namn@foretag.se.' : undefined} autoComplete="email" />
                      <Field label="Telefon (valfritt)" id="phone" type="tel" value={form.phone} onChange={value => setForm(previous => ({ ...previous, phone: value }))} autoComplete="tel" />
                    </div>
                  </div>
                  <div hidden aria-hidden="true">
                    <Label htmlFor="website">Webbplats</Label>
                    <Input id="website" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={event => setWebsite(event.target.value)} />
                  </div>
                  <p className="rounded-xl border bg-muted/30 p-4 text-xs text-muted-foreground">Genom att skicka uppdraget godkänner du att Updro kontaktar dig om förfrågan och delar uppdragsuppgifterna med relevanta byråer. Läs vår <Link to="/integritetspolicy" className="text-primary hover:underline">integritetspolicy</Link>.</p>
                </>
              )}

              <label htmlFor="newsletter-opt-in" className="flex items-start gap-3 rounded-xl border bg-muted/20 p-4 cursor-pointer">
                <Checkbox
                  id="newsletter-opt-in"
                  checked={form.newsletter_opt_in}
                  onCheckedChange={checked => setForm(previous => ({ ...previous, newsletter_opt_in: checked === true }))}
                  className="mt-0.5"
                />
                <span className="text-sm">
                  <span className="font-medium block">Ja tack, skicka nyheter och tips från Updro</span>
                  <span className="text-xs text-muted-foreground">Guider om byråval, digitala trender och nyheter – max ett par mejl i månaden. Du kan avregistrera dig när du vill.</span>
                </span>
              </label>

              <div className="space-y-2">
                {submissionError && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{submissionError} Dina uppgifter finns kvar här.</p>}
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep(1)}><ArrowLeft className="mr-2 h-4 w-4" />Tillbaka</Button>
                  <Button type="button" onClick={() => { setEmailTouched(true); if (canReview) setStep(3) }} disabled={!canReview} className="flex-1">Granska uppdraget <ArrowRight className="ml-2 h-4 w-4" /></Button>
                </div>
                {submitBlockReason && !loading && <p className="text-xs text-muted-foreground text-center" aria-live="polite">{submitBlockReason}</p>}
              </div>
            </div>
          )}

          {step === 3 && <div className="space-y-6">
            <h1 ref={stepHeading} tabIndex={-1} className="scroll-mt-24 font-display text-3xl font-bold leading-tight outline-hidden">Granska ditt uppdrag</h1>
            <p className="text-sm text-muted-foreground">Kontrollera uppgifterna. Uppdraget skickas först när du bekräftar nedan.</p>
            <section className="rounded-xl border p-4 space-y-3"><div className="flex justify-between gap-3"><h2 className="font-semibold">Beskrivning och kategori</h2><button type="button" className="min-h-11 text-primary underline" onClick={() => setStep(1)} aria-label="Redigera beskrivning och kategori">Redigera</button></div><p className="font-semibold">{form.title || inferTitle(form.description)}</p><p className="whitespace-pre-wrap break-words">{form.description}</p><p className="text-sm text-muted-foreground">{categoryLabel(form.category)}</p></section>
            <section className="rounded-xl border p-4 space-y-3"><div className="flex justify-between gap-3"><h2 className="font-semibold">Budget, start och kontakt</h2><button type="button" className="min-h-11 text-primary underline" onClick={() => setStep(2)} aria-label="Redigera budget, start och kontakt">Redigera</button></div><dl className="space-y-2 text-sm">
              <div><dt className="text-muted-foreground">Budget</dt><dd>{BUDGET_OPTIONS.find(option => option.value === form.budget_range)?.label}</dd></div>
              <div><dt className="text-muted-foreground">Önskad start</dt><dd>{START_TIME_OPTIONS.find(option => option.value === form.start_time)?.label}</dd></div>
              <div><dt className="text-muted-foreground">Beställare</dt><dd>{form.is_company ? form.company_name || 'Företag' : 'Privatperson'}{form.full_name && ` · ${form.full_name}`}</dd></div>
              <div><dt className="text-muted-foreground">E-post</dt><dd className="break-all">{isAuthenticated ? user?.email : form.email}</dd></div>
              {form.phone && <div><dt className="text-muted-foreground">Telefon</dt><dd>{form.phone}</dd></div>}
              <div><dt className="text-muted-foreground">Nyheter och tips</dt><dd>{form.newsletter_opt_in ? 'Ja' : 'Nej'}</dd></div>
            </dl></section>
            {submissionError && <p role="alert" className="rounded-xl border border-destructive p-3 text-sm text-destructive">{submissionError} Dina uppgifter finns kvar här.</p>}
            {submitBlockReason && <p className="text-sm text-muted-foreground" aria-live="polite">{submitBlockReason}</p>}
            <div className="flex flex-wrap gap-3"><Button type="button" variant="outline" disabled={loading} onClick={() => setStep(2)}>Tillbaka</Button><Button type="button" onClick={publish} disabled={loading || !canSubmit} className="flex-1">{loading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Skickar...</> : <>{isAuthenticated ? 'Skicka in gratis' : 'Skicka uppdrag gratis'}<Sparkles className="ml-2 h-4 w-4" /></>}</Button></div>
          </div>}

          {step === 4 && (
            <div className="space-y-6 py-8" aria-live="polite">
              <div className="text-center">
                <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center"><CheckCircle2 className="h-8 w-8 text-emerald-600" /></div>
                <h1 ref={stepHeading} tabIndex={-1} className="mt-4 font-display text-2xl font-bold scroll-mt-24 outline-hidden">Ditt uppdrag är mottaget</h1>
                <p className="mt-2 text-muted-foreground max-w-md mx-auto">
                  {confirmationEmailSent
                    ? <>En bekräftelse har skickats till {form.email.trim() ? <strong className="text-foreground">{form.email.trim().toLowerCase()}</strong> : 'e-postadressen du angav'}.</>
                    : isAuthenticated
                      ? <>Förfrågan är sparad i ditt konto.</>
                      : <>Förfrågan är sparad, men bekräftelsemejlet kunde inte skickas. Spara referensen nedan. Du behöver inte skicka uppdraget igen.</>}
                </p>
              </div>

              <div className="rounded-xl border bg-card p-5 max-w-md mx-auto space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Referens</p>
                    <p className="mt-1 font-mono text-sm break-all text-foreground">
                      {submittedProjectId ? `#${submittedProjectId.slice(0, 8).toUpperCase()}` : '–'}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    Under granskning
                  </span>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">Vad händer nu</p>
                  <ol className="space-y-2 text-sm">
                    <li className="flex gap-2"><span className="font-semibold text-primary">1.</span><span>Updro granskar briefen så att kategori, budget och kontaktuppgifter är användbara.</span></li>
                    <li className="flex gap-2"><span className="font-semibold text-primary">2.</span><span>Uppdraget öppnas för matchande svenska byråer inom rätt kategori.</span></li>
                    <li className="flex gap-2"><span className="font-semibold text-primary">3.</span><span>Högst tre relevanta byråer kan lämna offert. Du får notis när en offert kommer in.</span></li>
                  </ol>
                  <p className="mt-3 text-xs text-muted-foreground">
                    Svarstiden varierar beroende på kategori och tillgängliga byråer. Vi lovar ingen viss svarstid, men meddelar dig direkt när en offert är på plats.
                  </p>
                </div>
              </div>

              {isAuthenticated ? (
                <div className="text-center">
                  <Button onClick={() => navigate(submittedProjectId ? `/dashboard/buyer/uppdrag/${submittedProjectId}` : '/dashboard/buyer')}>
                    Följ uppdraget i din dashboard
                  </Button>
                </div>
              ) : (
                <div className="rounded-xl bg-muted/40 p-4 max-w-md mx-auto text-left">
                  <p className="text-sm font-semibold mb-2">Följ offerterna på ett ställe</p>
                  <p className="text-sm text-muted-foreground mb-3">Skapa ett gratis konto med samma e-postadress. Kopplingen sker säkert efter att e-postadressen har bekräftats.</p>
                  <Button className="w-full" asChild><Link to={registerLink}>Skapa gratis konto</Link></Button>
                </div>
              )}
            </div>
          )}
          </div>
          {step <= totalSteps && <BuyerConfidence />}
        </div>
      </main>
      <Footer />
    </div>
  )
}


const DescriptionHelp = ({ length, message: override }: { length: number; message?: string | undefined }) => {
  const message = override || descriptionHelpMessage(length)
  const tone = length >= 40 && !override ? 'text-primary' : 'text-muted-foreground'
  return <p id="project-description-help" className={`text-xs mt-1 ${tone}`}>{message} · {length}/5000</p>
}

const ChoiceGrid = ({ label, hint, options, value, onSelect, twoColumns = false }: { label: string; hint?: string | undefined; options: readonly { value: string; label: string }[]; value: string; onSelect: (value: string) => void; twoColumns?: boolean }) => (
  <div>
    <Label>{label}</Label>
    {hint && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
    <div className={`grid gap-2 mt-2 ${twoColumns ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
      {options.map(option => (
        <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onSelect(option.value)} className={`flex min-h-12 items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm font-medium transition-colors ${value === option.value ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'}`}>
          <span aria-hidden="true" className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${value === option.value ? 'border-primary' : 'border-input'}`}>{value === option.value && <span className="h-2 w-2 rounded-full bg-primary" />}</span>{option.label}
        </button>
      ))}
    </div>
  </div>
)

const TypeButton = ({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) => (
  <button type="button" aria-pressed={active} onClick={onClick} className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-colors ${active ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'}`}>
    {icon}<span className="text-sm font-medium">{label}</span>
  </button>
)

const Field = ({ label, id, type = 'text', value, onChange, autoComplete, error }: { label: string; id: string; type?: string; value: string; onChange: (value: string) => void; autoComplete?: string | undefined; error?: string | undefined }) => (
  <div>
    <Label htmlFor={id}>{label}</Label>
    <Input id={id} type={type} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} maxLength={type === 'email' ? 254 : 120} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} className={`rounded-xl mt-1 ${error ? 'border-destructive focus-visible:ring-destructive' : ''}`} />
    {error && <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-destructive">{error}</p>}
  </div>
)

export default ProjectWizardV2
