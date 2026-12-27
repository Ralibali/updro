import { categoryLabel } from '@/lib/constants'
import { useCallback, useEffect, useState } from 'react'
import { Link } from '@/lib/router-compat'
import { ArrowRight, FileText, MessageCircle, Search } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import type { Tables } from '@/integrations/supabase/types'
import TrialBanner from '@/components/TrialBanner'
import SupplierNotificationsList from '@/components/supplier/SupplierNotificationsList'
import PushNotificationCard from '@/components/shared/PushNotificationCard'
import ActivationChecklist from '@/components/supplier/ActivationChecklist'
import ClientTipCard from '@/components/supplier/ClientTipCard'
import DueFollowUpsCard from '@/components/supplier/DueFollowUpsCard'
import { Button } from '@/components/ui/button'
import { BUDGET_LABELS } from '@/lib/constants'
import { formatOfferDeadline, timeAgo } from '@/lib/dateUtils'
import { canReceiveOffer, getProjectSlotSummaries, hasReservedSlot } from '@/lib/marketplaceActions'
import { useOfferSlotRefresh } from '@/hooks/useOfferSlotRefresh'
import { readOfferDraft } from '@/lib/offerDrafts'
import { projectCategoryValues } from '@/lib/projectMatching'

type Reservation = { id: string; title: string; until: string; hasDraft: boolean }

function dashboardAction(reservation: Reservation | undefined, needsCategories: boolean) {
  if (reservation) return {
    label: reservation.hasDraft ? 'Fortsätt skriva offert' : 'Skriv offert',
    href: '/dashboard/supplier/uppdrag/' + reservation.id,
    description: <>Er offertplats för <strong className="font-semibold text-foreground">{reservation.title}</strong> är reserverad till <time dateTime={reservation.until}>{formatOfferDeadline(reservation.until)}</time>.</>,
  }
  if (needsCategories) return {
    label: 'Välj tjänstekategorier',
    href: '/dashboard/supplier/profil',
    description: 'Välj vilka tjänster byrån erbjuder för att se uppdrag inom era kategorier.',
  }
  return {
    label: 'Hitta uppdrag',
    href: '/dashboard/supplier/uppdrag',
    description: 'Följ aktuella förfrågningar, offerter och kunddialoger.',
  }
}

const SupplierDashboard = () => {
  const { profile, supplierProfile, user, hasActiveSubscription } = useAuth()
  const [projects, setProjects] = useState<Tables<'projects'>[]>([])
  const [offers, setOffers] = useState<{ status: string | null }[]>([])
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set())
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [availabilityUnknown, setAvailabilityUnknown] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)
  const userId = user?.id
  const categories = (supplierProfile?.categories || []).join('|')
  const refresh = useCallback(() => setReload(n => n + 1), [])
  useOfferSlotRefresh(Date.parse(reservations[0]?.until || ''), refresh)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setLoading(true)
    setError(false)
    const load = async () => {
      try {
        const pageSize = 30
        const latest = (start: number) => {
          let query = supabase.from('projects').select('*').eq('status', 'active')
            .order('created_at', { ascending: false }).order('id').range(start, start + pageSize - 1)
          if (categories) query = query.in('category', projectCategoryValues(categories.split('|')))
          return query
        }
        const [projectResult, offerResult, unlockResult] = await Promise.all([
          latest(0),
          supabase.from('offers').select('status, project_id').eq('supplier_id', userId),
          supabase.from('unlocked_leads').select('project_id, projects!inner(id, title, status)').eq('supplier_id', userId).eq('projects.status', 'active'),
        ])
        if (projectResult.error) throw projectResult.error
        if (offerResult.error) throw offerResult.error
        if (unlockResult.error) throw unlockResult.error
        if (cancelled) return
        const offeredIds = new Set((offerResult.data || []).map(o => o.project_id))
        const unlocked = unlockResult.data || []
        const unanswered = unlocked.filter(row => !offeredIds.has(row.project_id))
        let page = projectResult.data || []
        let summaries = await getProjectSlotSummaries([...page.map(p => p.id), ...unanswered.map(u => u.project_id)])
        if (cancelled) return
        let missingSlots = !summaries
        const held: Reservation[] = []
        for (const row of unanswered) {
          const slot = summaries?.get(row.project_id)
          if (row.projects?.status === 'active' && hasReservedSlot(slot))
            held.push({ id: row.project_id, title: row.projects.title, until: slot.myReservedUntil, hasDraft: Boolean(readOfferDraft(userId, row.project_id)) })
        }
        held.sort((a, b) => Date.parse(a.until) - Date.parse(b.until))
        const heldIds = new Set(held.map(item => item.id))
        const recommendations: Tables<'projects'>[] = []
        let offset = 0
        while (!cancelled) {
          recommendations.push(...page.filter(p => p.buyer_id !== userId && !offeredIds.has(p.id) && !heldIds.has(p.id) && canReceiveOffer(p, summaries?.get(p.id))))
          if (recommendations.length >= 3 || page.length < pageSize) break
          offset += pageSize
          const next = await latest(offset)
          if (next.error) throw next.error
          page = next.data || []
          summaries = await getProjectSlotSummaries(page.map(p => p.id))
          if (!summaries) missingSlots = true
        }
        if (cancelled) return
        setProjects(recommendations.slice(0, 3))
        setReservations(held)
        setAvailabilityUnknown(missingSlots)
        setOffers(offerResult.data || [])
        setUnlockedIds(new Set(unlocked.map(u => u.project_id)))
      } catch { if (!cancelled) setError(true) }
      finally { if (!cancelled) setLoading(false) }
    }
    void load()
    return () => { cancelled = true }
  }, [userId, categories, reload])

  const accepted = offers.filter(o => o.status === 'accepted').length
  const pending = offers.filter(o => o.status === 'pending').length
  const action = dashboardAction(!loading && !error ? reservations[0] : undefined, Boolean(supplierProfile && !categories))
  const nextReservation = !loading && !error ? reservations[0] : undefined
  return (
    <div className="space-y-6">
      <header className="workspace-header">
        <div className="min-w-0 flex-1 basis-64">
          <p className="workspace-kicker">{profile?.company_name || 'Din byrå'}</p>
          <h1 className="workspace-title">Byråns översikt</h1>
          <p className="mt-3 max-w-2xl break-words text-sm text-muted-foreground">{action.description}</p>
        </div>
        <Button asChild className="workspace-pill workspace-pill--lime w-full sm:w-auto">
          <Link to={action.href}>{action.label}<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link>
        </Button>
      </header>
      <TrialBanner />

      <section aria-label="Byråns offerter och nästa steg" className="workspace-grid-3">
        <Link to="/dashboard/supplier/offerter" className="workspace-card workspace-card--dark">
          <p className="workspace-stat-label">Skickade offerter</p>
          <p className="workspace-stat-value">{loading || error ? '—' : offers.length}</p>
          <p className="workspace-stat-sub">{loading || error ? (error ? 'Offertstatus kunde inte hämtas' : 'Hämtar offertstatus') : accepted + (accepted === 1 ? ' accepterad offert' : ' accepterade offerter')}</p>
        </Link>
        <Link to="/dashboard/supplier/offerter" className="workspace-card">
          <p className="workspace-stat-label">Inväntar beslut</p>
          <p className="workspace-stat-value">{loading || error ? '—' : pending}</p>
          <p className="workspace-stat-sub">Följ dina förslag hos beställaren</p>
        </Link>
        <Link to={action.href} aria-label={nextReservation ? "Öppna nästa reserverade offertplats" : undefined} className="workspace-card workspace-card--lime">
          <p className="workspace-stat-label">{nextReservation ? 'Nästa offertdeadline' : 'Nästa steg'}</p>
          {nextReservation ? <>
            <p className="workspace-stat-value"><time dateTime={nextReservation.until}>{new Date(nextReservation.until).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', timeZone: 'Europe/Stockholm' })}</time></p>
            <p className="workspace-stat-sub break-words">{nextReservation.title}</p>
          </> : <>
            <p className="text-2xl leading-tight tracking-tight">{action.label}</p>
            <ArrowRight aria-hidden="true" className="mt-4 h-5 w-5" />
          </>}
        </Link>
      </section>

      <div className="workspace-grid-2">
        <div className="min-w-0 space-y-6">
          {!loading && !error && reservations.length > 0 && (
            <section aria-labelledby="reserved-heading" className="workspace-card workspace-card--white">
              <h2 id="reserved-heading" className="workspace-subheading">Era reserverade offertplatser</h2>
              <ul>{reservations.map(item => (
                <li key={item.id} className="workspace-next-step">
                  <Link to={'/dashboard/supplier/uppdrag/' + item.id} className="group flex w-full flex-wrap items-center justify-between gap-3">
                    <span className="min-w-0 flex-1 basis-56">
                      <span className="block break-words font-semibold">{item.title}</span>
                      {item.hasDraft && <span className="mt-1 block text-sm">Fortsätt med ditt offertutkast</span>}
                      <span className="workspace-project-meta mt-1 block">Lämna offert senast <time dateTime={item.until}>{formatOfferDeadline(item.until)}</time></span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium">Öppna<ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
                  </Link>
                </li>
              ))}</ul>
            </section>
          )}
          <DueFollowUpsCard />
          <section aria-labelledby="matched-heading" className="workspace-card workspace-card--white">
            <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
              <h2 id="matched-heading" className="workspace-subheading !mb-0">{categories ? 'Senaste inom era kategorier' : 'Senaste uppdragen'}</h2>
              <Link to={categories ? '/dashboard/supplier/uppdrag?vy=matchade' : '/dashboard/supplier/uppdrag'} className="text-sm font-medium underline underline-offset-4">Visa alla<span className="sr-only">{categories ? ' uppdrag inom era kategorier' : ' uppdrag'}</span></Link>
            </div>
            {!loading && !error && availabilityUnknown && <p role="status" className="mb-4 text-sm text-muted-foreground">Offertplatserna kunde inte kontrolleras. Öppna uppdraget för att se aktuell tillgänglighet.</p>}
            {loading ? <p role="status" className="py-6 text-sm text-muted-foreground">Hämtar uppdrag…</p> : error ? (
              <div role="alert" className="py-4">
                <p className="text-sm">Översikten kunde inte uppdateras.</p>
                <Button variant="outline" size="sm" className="workspace-pill mt-3" onClick={() => setReload(n => n + 1)}>Försök igen</Button>
              </div>
            ) : projects.length ? (
              <ul>{projects.map(p => <li key={p.id} className="workspace-next-step">
                <Link to={'/dashboard/supplier/uppdrag/' + p.id} className="group block w-full min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="workspace-project-meta">{categoryLabel(p.category)}</span>
                    <span className="workspace-project-meta">{timeAgo(p.created_at ?? '')}</span>
                  </div>
                  <h3 className="workspace-project-title mt-2 break-words">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">{BUDGET_LABELS[p.budget_range ?? ''] || 'Budget diskuteras'} · {p.city || 'Sverige'}</span>
                    <span className="font-medium">{unlockedIds.has(p.id) ? 'Upplåst · skicka offert →' : 'Visa uppdrag →'}</span>
                  </div>
                </Link>
              </li>)}</ul>
            ) : (
              <div className="py-3">
                <h3 className="font-semibold">Inga nya uppdrag{categories ? ' inom era kategorier' : ''} just nu</h3>
                <p className="mt-2 text-sm text-muted-foreground">{categories ? 'Du kan se alla uppdrag eller ändra vilka kategorier byrån arbetar med.' : 'Ange byråns kategorier så blir kommande matchningar mer relevanta.'}</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <Button className="workspace-pill" asChild variant="outline" size="sm"><Link to="/dashboard/supplier/uppdrag">Se alla uppdrag</Link></Button>
                  <Link to="/dashboard/supplier/profil" className="self-center text-sm underline underline-offset-4">Ändra byråprofil</Link>
                </div>
              </div>
            )}
          </section>
          <ClientTipCard />
        </div>
        <div className="min-w-0 space-y-6">
          <section className="workspace-card" aria-labelledby="supplier-shortcuts">
            <h2 id="supplier-shortcuts" className="workspace-subheading">Snabbåtkomst</h2>
            <nav aria-label="Byråns genvägar" className="flex flex-col gap-3">
              <Button asChild variant="outline" className="workspace-pill w-full justify-between"><Link to="/dashboard/supplier/uppdrag"><span className="inline-flex items-center gap-2"><Search aria-hidden="true" className="h-4 w-4" />Hitta uppdrag</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
              <Button asChild variant="outline" className="workspace-pill w-full justify-between"><Link to="/dashboard/supplier/offerter"><span className="inline-flex items-center gap-2"><FileText aria-hidden="true" className="h-4 w-4" />Mina offerter</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
              <Button asChild variant="outline" className="workspace-pill w-full justify-between"><Link to="/dashboard/supplier/chatt"><span className="inline-flex items-center gap-2"><MessageCircle aria-hidden="true" className="h-4 w-4" />Meddelanden</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
            </nav>
          </section>
          <ActivationChecklist />
          <SupplierNotificationsList />
          <details className="workspace-card">
            <summary className="cursor-pointer text-sm font-medium">Konto och aviseringar{supplierProfile ? ' · ' + (hasActiveSubscription ? 'Månadskort' : (supplierProfile.lead_credits || 0) + ' upplåsningskrediter') : ''}</summary>
            <div className="mt-4 space-y-4"><PushNotificationCard /><Link to="/dashboard/supplier/fakturering" className="inline-block text-sm underline underline-offset-4">Hantera betalplan och krediter</Link></div>
          </details>
        </div>
      </div>
    </div>
  )
}
export default SupplierDashboard
