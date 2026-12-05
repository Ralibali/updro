import { categoryLabel } from '@/lib/constants'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, FileText, MessageCircle, Search } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import type { Tables } from '@/integrations/supabase/types'
import TrialBanner from '@/components/TrialBanner'
import SupplierNotificationsList from '@/components/supplier/SupplierNotificationsList'
import PushNotificationCard from '@/components/shared/PushNotificationCard'
import ActivationChecklist from '@/components/supplier/ActivationChecklist'
import DueFollowUpsCard from '@/components/supplier/DueFollowUpsCard'
import { Button } from '@/components/ui/button'
import { CATEGORY_STYLES, BUDGET_LABELS } from '@/lib/constants'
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
  const [offers, setOffers] = useState<{ status: string }[]>([])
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
  return <div className="max-w-6xl space-y-7">
    <header className="updro-dashboard-heading">
      <div className="min-w-0 flex-1 basis-64"><p className="updro-eyebrow">{profile?.company_name || 'Din byrå'}</p><h1 className="mt-1 font-display text-2xl font-bold">Byråns översikt</h1><p className="mt-2 break-words text-sm text-muted-foreground">{action.description}</p></div>
      <Button asChild className="w-full sm:w-auto"><Link to={action.href}>{action.label} <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link></Button>
    </header>
    <TrialBanner />
    <div className="grid sm:grid-cols-3 gap-4">
      <Link to="/dashboard/supplier/uppdrag" className="rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"><Search className="h-5 w-5 text-primary" /><h2 className="mt-3 text-base font-semibold">Hitta uppdrag</h2><p className="mt-1 hidden text-sm text-muted-foreground sm:block">Läs brief och budget innan du låser upp kontakten.</p></Link>
      <Link to="/dashboard/supplier/offerter" className="rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"><FileText className="h-5 w-5 text-primary" /><h2 className="mt-3 text-base font-semibold">Mina offerter</h2><p className="mt-1 text-sm text-muted-foreground">{loading || error ? 'Följ offerter och bekräfta avtal.' : accepted ? accepted + (accepted === 1 ? ' accepterad · ' : ' accepterade · ') + pending + ' inväntar beslut' : pending ? pending + ' inväntar beställarens beslut' : 'Dina skickade offerter och avtal samlas här.'}</p></Link>
      <Link to="/dashboard/supplier/chatt" className="rounded-xl border bg-card p-5 transition-colors hover:border-primary/50"><MessageCircle className="h-5 w-5 text-primary" /><h2 className="mt-3 text-base font-semibold">Meddelanden</h2><p className="mt-1 hidden text-sm text-muted-foreground sm:block">Fortsätt dialogen med dina beställare.</p></Link>
    </div>
    {!loading && !error && reservations.length > 0 && <section aria-labelledby="reserved-heading" className="rounded-xl border bg-card p-5">
      <h2 id="reserved-heading" className="font-display text-lg font-semibold">Era reserverade offertplatser</h2>
      <ul className="mt-2 divide-y">{reservations.map(item => <li key={item.id}>
        <Link to={'/dashboard/supplier/uppdrag/' + item.id} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-primary">
          <span className="min-w-0 break-words font-semibold">{item.title}{item.hasDraft && <span className="block text-sm font-normal text-primary">Fortsätt med ditt offertutkast</span>}</span>
          <span className="text-sm">Lämna offert senast <time dateTime={item.until}>{formatOfferDeadline(item.until)}</time></span>
        </Link>
      </li>)}</ul>
    </section>}
    <section aria-labelledby="matched-heading">
      {!loading && !error && availabilityUnknown && <p role="status" className="mb-3 text-sm text-muted-foreground">
        Offertplatserna kunde inte kontrolleras. Öppna uppdraget för att se aktuell tillgänglighet.
      </p>}
      <div className="mb-3 flex items-center justify-between gap-3"><h2 id="matched-heading" className="font-display text-lg font-semibold">{categories ? 'Senaste inom era kategorier' : 'Senaste uppdragen'}</h2><Link to={categories ? '/dashboard/supplier/uppdrag?vy=matchade' : '/dashboard/supplier/uppdrag'} className="shrink-0 text-sm font-medium text-primary hover:underline">Visa alla<span className="sr-only">{categories ? ' uppdrag inom era kategorier' : ' uppdrag'}</span></Link></div>
      {loading ? <p role="status" className="rounded-xl border p-6 text-sm text-muted-foreground">Hämtar uppdrag…</p> : error ? <div role="alert" className="rounded-xl border p-5"><p className="text-sm">Översikten kunde inte uppdateras.</p><Button variant="outline" size="sm" className="mt-3" onClick={() => setReload(n => n + 1)}>Försök igen</Button></div> : projects.length ? <div className="space-y-3">{projects.map(p => <Link key={p.id} to={'/dashboard/supplier/uppdrag/' + p.id} className="block rounded-xl border bg-card p-4 transition-colors hover:border-primary/50">
        <span className={'inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ' + (CATEGORY_STYLES[p.category] || '')}>{categoryLabel(p.category)}</span>
        <h3 className="mt-2 font-semibold break-words">{p.title}</h3><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p><div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{BUDGET_LABELS[p.budget_range] || 'Budget diskuteras'} · {p.city || 'Sverige'} · {timeAgo(p.created_at)}</span><span className="font-medium text-primary">{unlockedIds.has(p.id) ? 'Upplåst · skicka offert →' : 'Visa uppdrag →'}</span></div>
      </Link>)}</div> : <div className="rounded-xl border bg-card p-5"><h3 className="font-semibold">Inga nya uppdrag{categories ? ' inom era kategorier' : ''} just nu</h3><p className="mt-1 hidden text-sm text-muted-foreground sm:block">{categories ? 'Du kan se alla uppdrag eller ändra vilka kategorier byrån arbetar med.' : 'Ange byråns kategorier så blir kommande matchningar mer relevanta.'}</p><div className="mt-3 flex flex-wrap gap-3"><Link to="/dashboard/supplier/uppdrag" className="text-sm font-medium text-primary hover:underline">Se alla uppdrag</Link><Link to="/dashboard/supplier/profil" className="text-sm font-medium text-primary hover:underline">Ändra byråprofil</Link></div></div>}
    </section>
    <DueFollowUpsCard />
    <ActivationChecklist />
    <SupplierNotificationsList />
    <details className="rounded-xl border p-4"><summary className="cursor-pointer text-sm font-medium">Konto och aviseringar{supplierProfile ? ' · ' + (hasActiveSubscription ? 'Månadskort' : (supplierProfile.lead_credits || 0) + ' upplåsningskrediter') : ''}</summary><div className="mt-4 space-y-4"><PushNotificationCard /><Link to="/dashboard/supplier/fakturering" className="inline-block text-sm text-primary hover:underline">Hantera betalplan och krediter</Link></div></details>
  </div>
}
export default SupplierDashboard
