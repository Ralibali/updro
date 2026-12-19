import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation } from '@/lib/router-compat'
import { ArrowRight, CalendarClock, CircleDollarSign, ListChecks, Trophy } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { categoryLabel } from '@/lib/constants'
import { timeAgo, formatPrice } from '@/lib/dateUtils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import OfferAttachment from '@/components/shared/OfferAttachment'
import OfferFollowUpEditor from '@/components/supplier/OfferFollowUpEditor'
import OfferRevisionEditor, { type EditableOffer } from '@/components/supplier/OfferRevisionEditor'
import { formatOfferRevisionPrice } from '@/lib/offerRevisions'
import { PAYMENT_PLAN_LABELS } from '@/lib/agreements'
import StartPortalButton from '@/components/portal/StartPortalButton'
import AgreementPanel from '@/components/agreements/AgreementPanel'
import {
  buildSupplierPipelineMetrics,
  isSupplierFollowUpDue,
  type SupplierOfferFollowUp,
} from '@/lib/supplierSalesPipeline'

function groupByMonth(offers: any[]) {
  const groups: Record<string, any[]> = {}
  offers.forEach(o => {
    const d = new Date(o.created_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const label = d.toLocaleDateString('sv-SE', { year: 'numeric', month: 'long' })
    if (!groups[key]) groups[key] = []
    groups[key].push({ ...o, monthLabel: label })
  })
  return Object.entries(groups)
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, items]) => ({ key, label: items[0].monthLabel, items }))
}

type OfferCardProps = {
  o: any
  supplierId?: string | undefined
  onRevise?: ((offer: EditableOffer, trigger: HTMLButtonElement) => void) | undefined
  followUp?: SupplierOfferFollowUp | undefined
  agreementRefreshKey?: string | undefined
  onFollowUpSaved?: ((followUp: SupplierOfferFollowUp | null) => void) | undefined
}

export const OfferCard = ({ o, supplierId, onRevise, followUp, agreementRefreshKey, onFollowUpSaved }: OfferCardProps) => (
  <article id={`offer-${o.id}`} className={`workspace-card workspace-card--white scroll-mt-24 ${o.status === 'accepted' ? '!border-foreground/40' : ''}`}>
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1 basis-48">
        <p className="workspace-project-meta mb-2">{o.projects?.category ? categoryLabel(o.projects.category) : 'Uppdrag'}</p>
        <h3 className="workspace-project-title break-words">{o.title}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{o.projects?.title || 'Uppdrag'} · {timeAgo(o.created_at)}{o.revision && <> · Version {o.revision}</>}</p>
      </div>
      <div className="min-w-0">
        <span className={`workspace-badge ${o.status === 'accepted' ? 'workspace-badge--ok' : ''}`}>
          {o.status === 'pending' ? 'Inväntar beslut' : o.status === 'accepted' ? 'Accepterad' : o.status === 'declined' ? 'Avböjd' : 'Återkallad'}
        </span>
        <p className="mt-3 break-words text-[28px] font-bold leading-8 tracking-tight">{formatOfferRevisionPrice(o.price)}{o.payment_plan === 'hourly' ? '/timme' : ''}</p>
        <p className="text-xs text-muted-foreground">Exkl. moms · {PAYMENT_PLAN_LABELS[o.payment_plan || 'fixed']}</p>
      </div>
    </div>
    <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">{o.status === 'accepted'
      ? 'Nästa steg: stäm av uppstarten med beställaren och granska samarbetsavtalet nedan.'
      : o.status === 'pending' ? 'Offerten är skickad. Du får en notis i Updro när beställaren fattar beslut.'
      : 'Du kan läsa ditt skickade förslag här och söka nya uppdrag.'}</p>
    <details className="mt-3 text-sm"><summary className="cursor-pointer font-medium underline underline-offset-4">Läs skickad offert</summary>
      <p className="mt-3 whitespace-pre-wrap break-words text-muted-foreground">{o.description}</p>
      {o.delivery_weeks && <p className="mt-2">Leveranstid: {o.delivery_weeks} veckor</p>}
      <OfferAttachment path={o.attachment_url} />
    </details>
    <div className="mt-4 flex flex-wrap gap-2">
      {onRevise && supplierId && o.supplier_id === supplierId && o.status === 'pending' && o.revision >= 1 && (
        <Button className="workspace-pill" type="button" size="sm" onClick={event => onRevise(o, event.currentTarget)}>Revidera offert</Button>
      )}
      {o.status === 'accepted' && <StartPortalButton offerId={o.id} />}
      <Button className="workspace-pill" asChild variant="outline" size="sm"><Link to={`/dashboard/supplier/uppdrag/${o.project_id}`}>Uppdrag och kontakt</Link></Button>
      {o.projects?.buyer_id && (o.status === 'accepted' || o.status === 'pending') && <Button className="workspace-pill" asChild variant="outline" size="sm"><Link to={`/dashboard/supplier/chatt?project=${o.project_id}&user=${o.projects.buyer_id}`}>Chatta med beställaren</Link></Button>}
    </div>
    {(o.status === 'pending' || o.status === 'accepted') && supplierId && onFollowUpSaved && (
      <OfferFollowUpEditor
        offerId={o.id}
        supplierId={supplierId}
        followUp={followUp}
        onSaved={onFollowUpSaved}
      />
    )}
    {o.status === 'accepted' && o.project_id && <AgreementPanel projectId={o.project_id} offerId={o.id} role="supplier" refreshKey={agreementRefreshKey} />}
  </article>
)

const SupplierOffers = () => {
  const { user } = useAuth()
  const userId = user?.id
  const { key: locationKey, hash } = useLocation()
  const requestId = useRef(0)
  const scrolledTo = useRef<string | null>(null)
  const [offers, setOffers] = useState<any[]>([])
  const [editing, setEditing] = useState<EditableOffer | null>(null)
  const [sent, setSent] = useState('')
  const triggerRef = useRef<HTMLButtonElement>(null)
  const pageTitle = useRef<HTMLHeadingElement>(null)
  const [followUps, setFollowUps] = useState<Record<string, SupplierOfferFollowUp>>({})
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [hasLoaded, setHasLoaded] = useState(false)

  const load = useCallback(async () => {
    if (!userId) return
    const request = ++requestId.current
    setError(false)
    try {
      const [offerResult, followUpResult] = await Promise.all([
        supabase.from('offers').select('*, projects(title, category, city, buyer_id)')
          .eq('supplier_id', userId).order('created_at', { ascending: false }),
        supabase.from('supplier_offer_followups').select('*')
          .eq('supplier_id', userId),
      ])
      if (offerResult.error) throw offerResult.error
      if (followUpResult.error) throw followUpResult.error
      if (request !== requestId.current) return

      setOffers(offerResult.data || [])
      // Realtime offer decisions must not reset text being edited in an
      // unchanged private sales plan merely because its row was fetched again.
      setFollowUps(previous => Object.fromEntries((followUpResult.data || []).map(item => {
        const existing = previous[item.offer_id]
        const unchanged = existing && existing.next_action === item.next_action
          && existing.follow_up_at === item.follow_up_at && existing.private_note === item.private_note
          && existing.updated_at === item.updated_at
        return [item.offer_id, unchanged ? existing : item]
      })))
      setHasLoaded(true)
    } catch {
      if (request === requestId.current) setError(true)
    } finally {
      if (request === requestId.current) setLoading(false)
    }
  }, [userId])
  const cancelPendingLoad = useCallback(() => { requestId.current++ }, [])

  useEffect(() => {
    setOffers([])
    setEditing(null)
    setSent('')
    setFollowUps({})
    setHasLoaded(false)
    setLoading(true)
  }, [userId])

  // A decision notification can navigate to the page that is already open.
  useEffect(() => {
    void load()
    return cancelPendingLoad
  }, [load, locationKey, cancelPendingLoad])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const queueRefresh = () => {
      if (cancelled) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => { timer = undefined; void load() }, 250)
    }
    const channel = supabase.channel(`supplier-offer-decisions-${userId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'offers', filter: `supplier_id=eq.${userId}` }, payload => {
        if (cancelled || payload.new["supplier_id"] !== userId) return
        queueRefresh()
      })
      .subscribe(status => { if (status === 'SUBSCRIBED') queueRefresh() })
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      cancelPendingLoad()
      void supabase.removeChannel(channel)
    }
  }, [userId, load, cancelPendingLoad])

  // Deep link: /dashboard/supplier/offerter#offer-<id> scrolls to the offer.
  useEffect(() => {
    if (loading) return
    const offerId = hash.slice(1)
    const target = locationKey + hash
    if (!offerId.startsWith('offer-') || scrolledTo.current === target) return
    const element = document.getElementById(offerId)
    if (element) {
      scrolledTo.current = target
      element.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
    }
  }, [loading, hash, offers, locationKey])

  const activeOffers = useMemo(() => offers
    .filter(o => o.status === 'pending' || o.status === 'accepted')
    .sort((a, b) => Number(isSupplierFollowUpDue(followUps[b.id]?.follow_up_at)) - Number(isSupplierFollowUpDue(followUps[a.id]?.follow_up_at))),
  [offers, followUps])
  const lostOffers = offers.filter(o => o.status === 'declined' || o.status === 'withdrawn')
  const pipelineMetrics = useMemo(
    () => buildSupplierPipelineMetrics(offers, followUps),
    [offers, followUps],
  )

  const filteredLost = useMemo(() => {
    if (!search.trim()) return lostOffers
    const q = search.toLowerCase()
    return lostOffers.filter(o =>
      o.title?.toLowerCase().includes(q) ||
      o.projects?.title?.toLowerCase().includes(q) ||
      o.projects?.category?.toLowerCase().includes(q)
    )
  }, [lostOffers, search])

  const lostByMonth = groupByMonth(filteredLost)

  const updateFollowUp = (offerId: string, followUp: SupplierOfferFollowUp | null) => {
    setFollowUps(current => {
      const next = { ...current }
      if (followUp) next[offerId] = followUp
      else delete next[offerId]
      return next
    })
  }

  const startRevision = (offer: EditableOffer, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger
    setSent('')
    setEditing(offer)
  }

  const onRevisionSaved = (updated: EditableOffer, newVersion: boolean) => {
    setOffers(previous => previous.map(offer => offer.id === updated.id && offer.status === 'pending' && offer.revision < updated.revision
      ? { ...offer, revision: updated.revision, title: updated.title, description: updated.description,
        price: updated.price, delivery_weeks: updated.delivery_weeks, payment_plan: updated.payment_plan } : offer))
    setSent(newVersion
      ? 'Version ' + updated.revision + ' av ”' + updated.title + '” har skickats till beställaren.'
      : 'Version ' + updated.revision + ' innehåller redan dessa villkor.')
    setEditing(null)
    void load()
  }

  return (
    <div className="space-y-6">
      <header className="workspace-header">
        <div className="min-w-0"><h1 ref={pageTitle} tabIndex={-1} className="workspace-title">Mina offerter</h1><p className="mt-3 text-sm text-muted-foreground">Följ dina förslag, håll kontakten och planera nästa steg privat.</p></div>
        <Button className="workspace-pill workspace-pill--lime" asChild><Link to="/dashboard/supplier/uppdrag">Hitta uppdrag<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link></Button>
      </header>
      {sent && <p role="status" className="workspace-card workspace-card--white text-sm">{sent}</p>}
      {editing && editing.supplier_id === userId && <OfferRevisionEditor key={editing.id} initial={editing}
        current={offers.find(offer => offer.id === editing.id && offer.supplier_id === userId)}
        onRefresh={load} onClose={() => setEditing(null)} onSaved={onRevisionSaved}
        returnFocus={() => (triggerRef.current?.isConnected ? triggerRef.current : pageTitle.current)?.focus()} />}
      {error && <div role="alert" className="workspace-card workspace-card--white"><p>{hasLoaded ? 'Offertstatus kunde inte uppdateras. Visar senast hämtade uppgifter.' : 'Offerterna kunde inte läsas.'}</p><Button variant="outline" onClick={load} className="workspace-pill mt-3">Försök igen</Button></div>}
      {loading ? <p role="status" className="workspace-card workspace-card--white text-sm text-muted-foreground">Laddar dina offerter…</p> : hasLoaded ? <>

      <section aria-label="Säljpipeline" className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-5">
        <div className="workspace-card workspace-card--dark min-w-0 !p-5">
          <p className="workspace-stat-label flex flex-wrap items-center gap-2"><CircleDollarSign aria-hidden="true" className="h-4 w-4" />Öppet fastprisvärde</p>
          <p className="break-words text-2xl leading-tight tracking-tight sm:text-3xl">{formatPrice(pipelineMetrics.pendingValueSek)}</p>
        </div>
        <div className="workspace-card min-w-0 !p-5">
          <p className="workspace-stat-label flex flex-wrap items-center gap-2"><Trophy aria-hidden="true" className="h-4 w-4" />Vunnet fastprisvärde</p>
          <p className="break-words text-2xl leading-tight tracking-tight sm:text-3xl">{formatPrice(pipelineMetrics.wonValueSek)}</p>
        </div>
        <div className={'workspace-card min-w-0 !p-5 ' + (pipelineMetrics.dueFollowUps > 0 ? 'workspace-card--lime' : '')}>
          <p className="workspace-stat-label flex flex-wrap items-center gap-2"><CalendarClock aria-hidden="true" className="h-4 w-4" />Följ upp nu</p>
          <p className="workspace-stat-value">{pipelineMetrics.dueFollowUps}</p>
        </div>
        <div className="workspace-card min-w-0 !p-5">
          <p className="workspace-stat-label flex flex-wrap items-center gap-2"><ListChecks aria-hidden="true" className="h-4 w-4" />Saknar nästa steg</p>
          <p className="workspace-stat-value">{pipelineMetrics.missingNextStep}</p>
        </div>
      </section>

      <Tabs defaultValue="active">
        <TabsList className="workspace-filter-pills mb-5 h-auto justify-start bg-transparent p-0">
          <TabsTrigger value="active" className="workspace-filter-chip">Aktiva ({activeOffers.length})</TabsTrigger>
          <TabsTrigger value="lost" className="workspace-filter-chip">Ej vunna ({lostOffers.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="active">
          {activeOffers.length === 0 ? (
            <div className="workspace-empty-state">
              <p className="text-muted-foreground">Du har inga aktiva offerter just nu.</p>
            </div>
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-2">
              {activeOffers.map(o => (
                <OfferCard
                  key={o.id}
                  o={o}
                  supplierId={userId}
                  onRevise={startRevision}
                  agreementRefreshKey={locationKey}
                  followUp={followUps[o.id]}
                  onFollowUpSaved={followUp => updateFollowUp(o.id, followUp)}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="lost">
          <Input
            type="search"
            aria-label="Sök bland ej vunna offerter"
            placeholder="Sök bland ej vunna offerter..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="workspace-search-input mb-5 max-w-sm"
          />

          {lostByMonth.length === 0 ? (
            <div className="workspace-empty-state">
              <p className="text-muted-foreground">Inga ej vunna offerter att visa.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {lostByMonth.map(group => (
                <div key={group.key}>
                  <h3 className="font-display font-semibold text-sm text-muted-foreground uppercase tracking-wider mb-3 capitalize">
                    {group.label}
                  </h3>
                  <div className="grid items-start gap-5 lg:grid-cols-2">
                    {group.items.map(o => <OfferCard key={o.id} o={o} />)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
      </> : null}
    </div>
  )
}

export default SupplierOffers
