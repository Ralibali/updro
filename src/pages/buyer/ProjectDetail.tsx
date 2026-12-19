import { categoryLabel } from '@/lib/constants'
import { useCallback, useEffect, useState, useRef } from 'react'
import { useParams, Link, useLocation, useNavigate } from '@/lib/router-compat'
import { supabase } from '@/integrations/supabase/client'
import { Check, X, Phone, Mail, Trash2, MessageCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BUDGET_LABELS, START_TIME_LABELS } from '@/lib/constants'
import { timeAgo } from '@/lib/dateUtils'
import { formatOfferPrice } from '@/lib/offerComparison'
import { chatLink } from '@/lib/chat'
import { toast } from 'sonner'
import { decideOfferVersion } from '@/lib/offerRevisions'
import { PAYMENT_PLAN_LABELS } from '@/lib/agreements'
import OfferAttachment from '@/components/shared/OfferAttachment'
import { trackAgencySelected } from '@/lib/analytics'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import ProjectStepper from '@/components/shared/ProjectStepper'
import BuyerDecisionCard from '@/components/shared/BuyerDecisionCard'
import RatingDisplay from '@/components/shared/RatingDisplay'
import VerificationChecklist from '@/components/shared/VerificationChecklist'
import ProjectOutcomeCard from '@/components/buyer/ProjectOutcomeCard'
import AgreementPanel from '@/components/agreements/AgreementPanel'
import ReviewCard from '@/components/buyer/ReviewCard'
import OfferComparison, { type BuyerOffer } from '@/components/buyer/OfferComparison'
import OfferRevisionHistory, { OfferTerms } from '@/components/buyer/OfferRevisionHistory'
import OfferQuestionLink from '@/components/buyer/OfferQuestionLink'
import ProjectRemoveDialog from '@/components/buyer/ProjectRemoveDialog'

const offerPriority: Record<string, number> = { accepted: 0, pending: 1 }

const ProjectDetail = () => {
  const { id } = useParams()
  const { hash, key } = useLocation()
  const navigate = useNavigate()
  const [project, setProject] = useState<any>(null)
  const [offers, setOffers] = useState<any[]>([])
  const [confirmOffer, setConfirmOffer] = useState<BuyerOffer | null>(null)
  const reviewAfterClose = useRef<string | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const offersRef = useRef<HTMLDivElement>(null)
  const agreementRef = useRef<HTMLDivElement>(null)
  const reviewRef = useRef<HTMLDivElement>(null)

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [deciding, setDeciding] = useState(false)
  const decidingRef = useRef(false)
  const requestId = useRef(0)

  const load = useCallback(async () => {
    if (!id) return
    const current = ++requestId.current
    setLoading(true)
    setLoadError(null)
    try {
      const [projectResult, offerResult] = await Promise.all([
        supabase.from('projects').select('*').eq('id', id).single(),
        supabase.rpc('get_buyer_project_offers', { p_project_id: id }),
      ])
      if (projectResult.error) throw projectResult.error
      if (offerResult.error) throw offerResult.error
      if (!Array.isArray(offerResult.data)) throw new Error('Offertlistan kunde inte läsas.')
      if (current !== requestId.current) return
      setProject(projectResult.data)
      setOffers(offerResult.data)
    } catch {
      if (current === requestId.current) setLoadError('Kunde inte läsa uppdraget och dess offerter. Försök igen.')
    } finally {
      if (current === requestId.current) setLoading(false)
    }
  }, [id])

  const cancelPendingLoad = useCallback(() => { requestId.current++ }, [])
  useEffect(() => { setProject(null); setOffers([]); setConfirmOffer(null); void load(); return cancelPendingLoad }, [load, cancelPendingLoad, key])
  useEffect(() => {
    if (!id) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const queueRefresh = () => {
      if (cancelled) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => { timer = undefined; void load() }, 250)
    }
    const refreshOffer = (payload: { new: Record<string, unknown> }) => {
      if (payload.new["project_id"] === id) queueRefresh()
    }
    const filter = { schema: 'public', table: 'offers', filter: `project_id=eq.${id}` }
    const channel = supabase.channel(`buyer-project-offers-${id}`)
      .on('postgres_changes', { ...filter, event: 'INSERT' }, refreshOffer)
      .on('postgres_changes', { ...filter, event: 'UPDATE' }, refreshOffer)
      .subscribe(status => { if (status === 'SUBSCRIBED') queueRefresh() })
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
      cancelPendingLoad()
      void supabase.removeChannel(channel)
    }
  }, [id, load, cancelPendingLoad])
  const loadedId = project?.id
  const linkedOffer = offers.find(offer => hash === `#offer-${offer.id}`)?.id
  useEffect(() => {
    if (loadedId !== id) return
    const target = linkedOffer ? document.getElementById(`offer-${linkedOffer}`) : hash === '#offerter' ? offersRef.current : null
    target?.focus({ preventScroll: true })
    target?.scrollIntoView?.({ block: 'start' })
  }, [hash, loadedId, id, linkedOffer])

  const isCurrentPendingOffer = (snapshot: BuyerOffer) => offers.some(offer =>
    offer.id === snapshot.id && offer.status === 'pending' && (offer.revision ?? 1) === (snapshot.revision ?? 1))

  const handleDecision = async (snapshot: BuyerOffer, decision: 'accepted' | 'declined') => {
    if (decidingRef.current || loading || loadError || !isCurrentPendingOffer(snapshot)) return
    const offerId = snapshot.id
    decidingRef.current = true
    setDeciding(true)
    try {
      await decideOfferVersion(offerId, decision, snapshot.revision ?? 1)
      setOffers(previous => previous.map(offer => offer.id === offerId ? { ...offer, status: decision }
        : decision === 'accepted' && offer.status === 'pending' ? { ...offer, status: 'declined' } : offer))
      if (decision === 'accepted') {
        setProject((previous: any) => ({ ...previous, status: 'closed' }))
        try { trackAgencySelected(project?.category, project?.city) } catch { /* Analytics must not block the saved decision. */ }
      }
      setConfirmOffer(null)
      toast.success(decision === 'accepted' ? 'Offert accepterad. Granska och skapa ert samarbetsavtal.' : 'Offerten är avböjd. Byrån har fått en notis.')
      await load()
    } catch (cause) {
      reviewAfterClose.current = confirmOffer ? offerId : null
      setConfirmOffer(null)
      toast.error((cause as { message?: string })?.message || 'Beslutet kunde inte sparas. Granska offerten igen.')
      await load()
    } finally {
      decidingRef.current = false
      setDeciding(false)
    }
  }

  const focusSection = (section: HTMLElement | null) => {
    if (!section) return
    section.focus({ preventScroll: true })
    section.scrollIntoView?.({ block: 'start' })
  }

  const scrollToOffers = () => focusSection(offersRef.current)
  const showOffer = (offerId: string) => focusSection(document.getElementById(`offer-${offerId}`))

  const handleProjectClosed = () => {
    setProject((prev: any) => prev ? { ...prev, status: 'closed' } : prev)
    setOffers(prev => prev.map(o => o.status === 'pending' ? { ...o, status: 'declined' } : o))
  }

  if (loading && !project) return <p role="status" className="py-6 text-muted-foreground">Hämtar uppdrag och offerter…</p>
  if (!project) return <div role="alert" className="workspace-card workspace-card--white"><p>{loadError || 'Uppdraget kunde inte hittas.'}</p><Button onClick={load} className="mt-3">Försök igen</Button></div>

  const displayedOffers = [...offers].sort((a, b) => (offerPriority[a.status] ?? 2) - (offerPriority[b.status] ?? 2))

  const confirmIsCurrent = confirmOffer && isCurrentPendingOffer(confirmOffer)

  return (
    <>
      <div className="workspace-page">
        {loadError && <div role="alert" className="workspace-card workspace-card--white mb-6 border-destructive/30"><p>{loadError}</p><Button variant="outline" onClick={load} disabled={loading} className="mt-2">Försök igen</Button></div>}
        <header className="workspace-header">
          <div className="flex w-full items-start justify-between gap-5">
            <div className="min-w-0">
              <p className="workspace-kicker">{categoryLabel(project.category)}</p>
              <h1 className="workspace-title break-words">{project.title}</h1>
            </div>
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={offers.some(offer => offer.status === 'accepted')}
              aria-label="Hantera borttagning av uppdrag"
              className="shrink-0 rounded-full p-3 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              title={offers.some(offer => offer.status === 'accepted') ? 'Uppdrag med accepterad offert bevaras för er överenskommelse' : 'Hantera borttagning av uppdrag'}
            >
              <Trash2 className="h-5 w-5" />
            </button>
          </div>
        </header>
        <ProjectStepper
          project={project}
          offers={offers}
          onScrollToOffers={scrollToOffers}
          onOpenAgreement={() => focusSection(agreementRef.current)}
          onOpenReview={offers.some(offer => offer.status === 'accepted') ? () => focusSection(reviewRef.current) : undefined}
        />
        <section aria-labelledby="project-description" className="workspace-card mb-6">
          <h2 id="project-description" className="workspace-subheading">Beskrivning</h2>
          <p className="whitespace-pre-wrap break-words">{project.description}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="workspace-badge">Budget {BUDGET_LABELS[project.budget_range] || 'ej angiven'}</span>
            {START_TIME_LABELS[project.start_time] && <span className="workspace-badge">{START_TIME_LABELS[project.start_time]}</span>}
            {project.city && <span className="workspace-badge">{project.city}</span>}
            {project.created_at && <span className="workspace-project-meta self-center">{timeAgo(project.created_at)}</span>}
          </div>
        </section>

        {/* Decision card */}
        <BuyerDecisionCard
          project={project}
          offers={offers}
          onScrollToOffers={scrollToOffers}
          onProjectClosed={handleProjectClosed}
        />

        {id && (
          <ProjectOutcomeCard
            projectId={id}
            buyerId={project.buyer_id}
            offers={offers}
          />
        )}

        <div id="offerter" tabIndex={-1} ref={offersRef} role="region" aria-label="Inkomna offerter" className="scroll-mt-24 rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
          {id && (
            <OfferComparison key={project.id}
              projectId={id}
              budgetRange={project.budget_range}
              offers={offers}
              disabled={deciding || loading || !!loadError}
              onAccept={setConfirmOffer}
              onShowOffer={showOffer}
            />
          )}

          <h2 className="workspace-subheading">
            Inkomna offerter ({offers.length})
          </h2>

          {offers.length === 0 ? (
            <div className="workspace-empty-state">
              <p className="text-muted-foreground">{project.status === 'active' ? 'Uppdraget är öppet. Här visas de offerter som byråerna skickar.'
                : project.status === 'pending' ? 'Uppdraget väntar på granskning. Byråerna kan lämna offert när det är publicerat.' : 'Det finns inga offerter för det här uppdraget.'}</p>
            </div>
          ) : (
            <div className="workspace-grid-2-equal">
              {displayedOffers.map(offer => {
                const sp = offer.supplier_profiles
                const agencyName = offer.profiles?.company_name || offer.profiles?.full_name || 'Byrå'
                const questionProps = id && offer.status === 'pending'
                  ? { projectId: id, supplierId: offer.supplier_id, agencyName }
                  : null
                return (
                  <div key={offer.id} id={`offer-${offer.id}`} tabIndex={-1} className={'workspace-offer-card scroll-mt-24 outline-hidden focus-visible:ring-2 focus-visible:ring-ring ' + (offer.status === 'accepted' ? 'is-selected' : '')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words font-bold">{agencyName}</h3>
                        <p className="workspace-project-meta">{offer.profiles?.city} · {timeAgo(offer.created_at)}</p>
                        {sp && (
                          <div className="mt-2">
                            <RatingDisplay avgRating={sp.avg_rating || 0} reviewCount={sp.review_count || 0} />
                          </div>
                        )}
                      </div>
                      <span className={'workspace-badge shrink-0 ' + (offer.status === 'accepted' ? 'workspace-badge--ok' : offer.status === 'pending' ? 'workspace-badge--lime' : '')}>
                        {offer.status === 'pending' ? (offer.revision > 1 ? 'Reviderad' : 'Ny') : offer.status === 'accepted' ? 'Accepterad' : offer.status === 'withdrawn' ? 'Återkallad' : 'Avböjd'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm">
                      <span className="workspace-offer-price">{formatOfferPrice(offer)}{Number.isFinite(offer.price) && offer.price > 0 && <span className="ml-1 text-xs font-normal text-muted-foreground">exkl. moms</span>}</span>
                      {questionProps && (offer.payment_plan === 'hourly' || !Number.isFinite(offer.price) || offer.price <= 0)
                        && <OfferQuestionLink {...questionProps} topic="price" />}
                      {offer.delivery_weeks > 0 ? <span className="text-muted-foreground">{offer.delivery_weeks} {offer.delivery_weeks === 1 ? 'vecka' : 'veckor'}</span>
                        : questionProps && <OfferQuestionLink {...questionProps} topic="timeline" />}
                      {offer.payment_plan && <span className="text-muted-foreground capitalize">{PAYMENT_PLAN_LABELS[offer.payment_plan] || offer.payment_plan}</span>}
                    </div>

                    {/* Verification checklist */}
                    {sp && (
                      <VerificationChecklist
                        isVerified={sp.is_verified}
                        hasFskatt={sp.has_fskatt}
                        creditCheckPassed={sp.credit_check_passed}
                        completedProjects={sp.completed_projects}
                      />
                    )}

                    <div>
                      <p className="workspace-project-meta">Version {offer.revision ?? 1}</p>
                      <h4 className="font-bold">{offer.title}</h4>
                    </div>
                    <div>
                      <p className="text-sm whitespace-pre-wrap break-words">{offer.description}</p>
                      {questionProps && <OfferQuestionLink {...questionProps} topic="scope" />}
                    </div>

                    {offer.revision > 1 && <OfferRevisionHistory key={offer.revision} offerId={offer.id} revision={offer.revision} />}

                    <OfferAttachment path={offer.attachment_url} />

                    {/* Contact info when accepted */}
                    {offer.status === 'accepted' && offer.profiles && (
                      <div className="mt-4 pt-4 border-t border-border">
                        <p className="text-xs font-semibold text-muted-foreground mb-2">Kontaktuppgifter</p>
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-lg font-bold text-primary border-2 border-accent">
                            {(sp?.contact_name || offer.profiles.full_name || '?')[0]}
                          </div>
                          <div>
                            <p className="font-semibold text-sm">
                              {sp?.contact_name || offer.profiles.full_name}
                            </p>
                            {(sp?.contact_phone || offer.profiles.phone) && (
                              <a
                                href={`tel:${sp?.contact_phone || offer.profiles.phone}`}
                                className="flex items-center gap-1 text-sm text-primary hover:underline"
                              >
                                <Phone size={12} />
                                {sp?.contact_phone || offer.profiles.phone}
                              </a>
                            )}
                            {offer.profiles.email && <a
                              href={`mailto:${sp?.contact_email || offer.profiles.email}`}
                              className="flex items-center gap-1 text-sm text-primary hover:underline"
                            >
                              <Mail size={12} />
                              {sp?.contact_email || offer.profiles.email}
                            </a>}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap gap-2 pt-2">
                      {offer.status === 'pending' && (
                        <>
                          <Button size="sm" disabled={deciding || loading || !!loadError} onClick={() => setConfirmOffer(offer)} className="workspace-pill workspace-pill--dark">
                            <Check className="mr-1 h-3 w-3" /> Acceptera
                          </Button>
                          <Button size="sm" variant="outline" className="workspace-pill" disabled={deciding || loading || !!loadError} onClick={() => handleDecision(offer, 'declined')}>
                            <X className="mr-1 h-3 w-3" /> Avböj
                          </Button>
                        </>
                      )}
                      {id && (offer.status === 'pending' || offer.status === 'accepted') && (
                        <Button asChild size="sm" className="workspace-pill" variant={offer.status === 'accepted' ? 'default' : 'outline'}>
                          <Link to={chatLink('buyer', id, offer.supplier_id)}>
                            <MessageCircle className="mr-1 h-3 w-3" aria-hidden="true" /> Chatta med byrån
                          </Link>
                        </Button>
                      )}
                    </div>

                    {offer.status === 'accepted' && id && (
                      <>
                        <div ref={agreementRef} tabIndex={-1} role="group" aria-label="Avtal med vald byrå" className="scroll-mt-24 rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
                          <AgreementPanel projectId={id} offerId={offer.id} role="buyer" />
                        </div>
                        <div ref={reviewRef} tabIndex={-1} role="group" aria-label="Omdöme om vald byrå" className="scroll-mt-24 rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
                          <ReviewCard projectId={id} supplierId={offer.supplier_id} supplierName={offer.profiles?.company_name || offer.profiles?.full_name} />
                        </div>
                      </>
                    )}

                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {/* Confirm accept dialog */}
      <Dialog open={!!confirmOffer} onOpenChange={() => { if (!deciding) setConfirmOffer(null) }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto" onCloseAutoFocus={event => {
          if (reviewAfterClose.current) {
            event.preventDefault()
            showOffer(reviewAfterClose.current)
            reviewAfterClose.current = null
          }
        }}>
          <DialogHeader>
            <DialogTitle>Acceptera offert?</DialogTitle>
            <DialogDescription>
              Version {confirmOffer?.revision ?? 1} från {confirmOffer?.profiles?.company_name || confirmOffer?.profiles?.full_name || 'byrån'}. Priser exklusive moms.
              Övriga offerter markeras som avböjda när du accepterar.
            </DialogDescription>
          </DialogHeader>
          {confirmOffer && <OfferTerms terms={confirmOffer} />}
          {confirmOffer && !confirmIsCurrent && <p role="alert" className="rounded-lg bg-muted p-3 text-sm">Offerten har ändrats sedan du öppnade den. Granska de aktuella villkoren innan du bestämmer dig.</p>}
          {loadError && <p role="alert">{loadError}</p>}
          <div className="flex flex-wrap gap-3 mt-2">
            <Button variant="outline" disabled={deciding} onClick={() => setConfirmOffer(null)}>Avbryt</Button>
            {confirmOffer && !confirmIsCurrent ? (
              <Button onClick={() => { reviewAfterClose.current = confirmOffer.id; setConfirmOffer(null) }}>Granska aktuell offert</Button>
            ) : loadError ? (
              <Button onClick={load} disabled={loading}>Hämta offerten igen</Button>
            ) : (
              <Button disabled={deciding || loading || !confirmOffer} onClick={() => confirmOffer && handleDecision(confirmOffer, 'accepted')} className="workspace-pill workspace-pill--dark">
                {deciding ? 'Sparar beslut…' : 'Acceptera offerten'}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete, or close when agencies are already involved */}
      <ProjectRemoveDialog
        project={showDeleteConfirm && project ? project : null}
        offers={{
          total: offers.length,
          pending: offers.filter(offer => offer.status === 'pending').length,
          accepted: offers.some(offer => offer.status === 'accepted'),
        }}
        onOpenChange={setShowDeleteConfirm}
        onDeleted={() => navigate('/dashboard/buyer/uppdrag')}
        onClosed={handleProjectClosed}
      />
    </>
  )
}

export default ProjectDetail
