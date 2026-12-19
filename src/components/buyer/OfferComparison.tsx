import { useState, type ReactNode } from 'react'
import { Link } from '@/lib/router-compat'
import { BadgeCheck, Check, Clock3, MessageCircle, Minus, Paperclip, Star, Wallet, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PAYMENT_PLAN_LABELS } from '@/lib/agreements'
import { timeAgo } from '@/lib/dateUtils'
import { chatLink } from '@/lib/chat'
import type { OfferClarificationTopic } from '@/lib/offerClarification'
import OfferQuestionLink from './OfferQuestionLink'
import {
  BUDGET_FIT_LABELS,
  HIGHLIGHT_LABELS,
  MIN_OFFERS_TO_COMPARE,
  budgetFit,
  formatOfferPrice,
  formatOfferRevisionPrice,
  comparableOffers,
  offerHighlights,
  type ComparableOffer,
  type OfferHighlight,
} from '@/lib/offerComparison'

export type BuyerOffer = ComparableOffer & {
  supplier_id: string
  revision?: number | null
  title: string
  description?: string | null
  attachment_url: string | null
  profiles?: { company_name?: string | null; full_name?: string | null; city?: string | null } | null
  supplier_profiles?: ComparableOffer['supplier_profiles'] & {
    is_verified?: boolean | null
    has_fskatt?: boolean | null
    credit_check_passed?: boolean | null
    completed_projects?: number | null
  } | null
}

interface OfferComparisonProps {
  projectId: string
  budgetRange: string | null
  offers: BuyerOffer[]
  disabled?: boolean
  onAccept: (offer: BuyerOffer) => void
  onShowOffer: (offerId: string) => void
}

const HIGHLIGHT_ICONS: Record<OfferHighlight, LucideIcon> = { lowest_price: Wallet, fastest: Clock3, top_rated: Star }

const agencyName = (offer: BuyerOffer) => offer.profiles?.company_name || offer.profiles?.full_name || 'Byrå'
const deliveryTime = (offer: BuyerOffer) => offer.delivery_weeks && offer.delivery_weeks > 0
  ? `${offer.delivery_weeks} ${offer.delivery_weeks === 1 ? 'vecka' : 'veckor'}`
  : 'Ej angiven'

const Yes = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5"><Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />{children}</span>
)
const No = ({ children }: { children: ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Minus className="h-4 w-4 shrink-0" aria-hidden="true" />{children}</span>
)

/** Puts the open offers next to each other so the buyer can decide in one place. */
export default function OfferComparison({ projectId, budgetRange, offers, disabled = false, onAccept, onShowOffer }: OfferComparisonProps) {
  const [hoursText, setHoursText] = useState('')
  const [showDetails, setShowDetails] = useState(false)
  if (offers.some(offer => offer.status === 'accepted')) return null
  const columns = comparableOffers(offers)
  if (columns.length < MIN_OFFERS_TO_COMPARE) return null
  const highlights = offerHighlights(columns)

  const hasHourly = columns.some(offer => offer.payment_plan === 'hourly')
  const hours = Number(hoursText.trim().replace(',', '.'))
  const validHours = /^\d+(?:[,.]\d{1,2})?$/.test(hoursText.trim()) && hours > 0 && hours <= 100000

  const question = (offer: BuyerOffer, topic: OfferClarificationTopic) => offer.status === 'pending'
    && <OfferQuestionLink projectId={projectId} supplierId={offer.supplier_id} agencyName={agencyName(offer)} topic={topic} />
  const needsTotal = (offer: BuyerOffer) => offer.payment_plan === 'hourly' || !Number.isFinite(offer.price) || offer.price <= 0
  const delivery = (offer: BuyerOffer) => <>
    <span className="block">{deliveryTime(offer)}</span>
    {!(offer.delivery_weeks && offer.delivery_weeks > 0) && question(offer, 'timeline')}
  </>

  const row = (label: string, render: (offer: BuyerOffer) => ReactNode) => (
    <tr className="border-t border-border">
      <th scope="row" className="sticky left-0 z-10 w-24 bg-card px-3 py-3 text-left align-top text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:w-40 md:px-4 md:text-xs">{label}</th>
      {columns.map(offer => <td key={offer.id} className="min-w-[11rem] px-3 py-3 align-top text-sm md:px-4">{render(offer)}</td>)}
    </tr>
  )

  return (
    <section aria-labelledby="offer-comparison-title" className="workspace-offer-comparison mb-8 overflow-hidden">
      <div className="border-b px-5 py-4">
        <h2 id="offer-comparison-title" className="workspace-subheading">Jämför offerterna</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {columns.length} offerter. Priser exklusive moms.
        </p>
      </div>
      <ul className="divide-y px-5 md:hidden" aria-label="Offerter i korthet">
        {columns.map(offer => (
          <li key={offer.id} className="min-w-0 py-3 [overflow-wrap:anywhere]">
            <h3 className="font-semibold">{agencyName(offer)}</h3>
            {(offer.revision ?? 0) > 1 && <p className="text-xs text-muted-foreground">Reviderad · Version {offer.revision}</p>}
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
              <div><dt className="text-xs text-muted-foreground">Pris</dt><dd>
                <span className="block font-medium">{formatOfferPrice(offer)}</span>
                {needsTotal(offer) && question(offer, 'price')}
              </dd></div>
              <div><dt className="text-xs text-muted-foreground">Leverans</dt><dd>{delivery(offer)}</dd></div>
              <div className="col-span-2"><dt className="text-xs text-muted-foreground">Vad ingår?</dt>
                <dd><span className="line-clamp-2">{offer.description?.trim() || 'Ej beskrivet'}</span>
                  {!offer.description?.trim() && question(offer, 'scope')}
                </dd>
              </div>
            </dl>
            <button type="button" onClick={() => onShowOffer(offer.id)}
              className="min-h-11 text-left text-sm font-medium text-primary underline underline-offset-4">
              Läs offerten från {agencyName(offer)}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="min-h-11 w-full border-t px-5 text-left text-sm font-semibold md:hidden"
        aria-expanded={showDetails} aria-controls="offer-comparison-details" onClick={() => setShowDetails(!showDetails)}>
        {showDetails ? 'Dölj detaljerad jämförelse' : 'Visa detaljerad jämförelse'}
      </button>
      <div id="offer-comparison-details" className={showDetails ? 'block' : 'hidden md:block'}>
        {hasHourly && <div className="px-5 py-4">
          <label htmlFor="comparison-hours" className="block text-sm font-medium">Räkna på antal timmar</label>
          <input id="comparison-hours" type="text" inputMode="decimal" value={hoursText}
            onChange={event => setHoursText(event.target.value)} placeholder="Exempelvis 40"
            aria-describedby="comparison-hours-help" aria-invalid={Boolean(hoursText) && !validHours}
            className="mt-1 w-40 rounded-md border bg-background px-3 py-2 text-sm" />
          <p id="comparison-hours-help" className="mt-1 text-xs text-muted-foreground">
            {hoursText && !validHours ? 'Ange ett positivt antal upp till 100 000 timmar med högst två decimaler.' : 'Använd din egen uppskattning för att jämföra timpris med offererade totalpriser.'}
          </p>
        </div>}
      <div className="table-scroll">
        <table className="w-full border-collapse">
          <caption className="sr-only">Jämförelse av {columns.length} offerter på pris, tidsplan, omdömen och verifiering</caption>
          <thead>
            <tr>
              <td className="sticky left-0 z-10 bg-card" />
              {columns.map(offer => (
                <th key={offer.id} scope="col" className="min-w-[11rem] px-3 pb-3 pt-4 text-left align-top md:px-4">
                  <span className="flex items-center gap-1.5 font-semibold">
                    {agencyName(offer)}
                    {offer.supplier_profiles?.is_verified && <BadgeCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verifierad byrå" />}
                  </span>
                  <span className="block text-xs font-normal text-muted-foreground">
                    {[(offer.revision ?? 0) > 1 && `Version ${offer.revision}`, offer.profiles?.city, offer.created_at && `inkom ${timeAgo(offer.created_at)}`].filter(Boolean).join(' · ')}
                  </span>
                  {(highlights.get(offer.id) || []).length > 0 && (
                    <span className="mt-2 flex flex-wrap gap-1">
                      {(highlights.get(offer.id) || []).map(highlight => {
                        const Icon = HIGHLIGHT_ICONS[highlight]
                        return (
                          <span key={highlight} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                            <Icon className="h-3 w-3" aria-hidden="true" />{HIGHLIGHT_LABELS[highlight]}
                          </span>
                        )
                      })}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row('Pris', offer => {
              const fit = budgetFit(offer, budgetRange)
              return (
                <>
                  <span className="block font-display text-lg font-semibold tabular-nums">
                    {formatOfferPrice(offer)}
                  </span>
                  {fit && <span className={`text-xs ${fit === 'over' ? 'text-amber-700 dark:text-amber-400' : 'text-muted-foreground'}`}>{BUDGET_FIT_LABELS[fit]}</span>}
                  {needsTotal(offer) && <div>{question(offer, 'price')}</div>}
                </>
              )
            })}
            {hasHourly && validHours && row('Vid ' + hours.toLocaleString('sv-SE') + ' timmar', offer => {
              if (!Number.isFinite(offer.price) || offer.price <= 0) return <No>Pris saknas</No>
              const hourly = offer.payment_plan === 'hourly'
              return <><strong>{formatOfferRevisionPrice(hourly ? hours * offer.price : offer.price)}</strong>
                <span className="block text-xs text-muted-foreground">{hourly ? 'Din uppskattade kostnad' : 'Offererat totalpris'}</span></>
            })}
            {row('Vad ingår?', offer => <>
              <span className="line-clamp-3 [overflow-wrap:anywhere]">{offer.description?.trim() || 'Ej beskrivet'}</span>
              {!offer.description?.trim() && question(offer, 'scope')}
            </>)}
            {row('Leverans', delivery)}
            {row('Betalning', offer => PAYMENT_PLAN_LABELS[offer.payment_plan || ''] || <No>Ej angivet</No>)}
            {row('Omdömen', offer => {
              const count = offer.supplier_profiles?.review_count || 0
              const rating = offer.supplier_profiles?.avg_rating || 0
              return count > 0
                ? <span className="inline-flex items-center gap-1"><Star className="h-4 w-4 fill-yellow-500 text-yellow-500" aria-hidden="true" />{rating.toFixed(1)} <span className="text-muted-foreground">({count})</span></span>
                : <No>Inga omdömen ännu</No>
            })}
            {row('Via Updro', offer => {
              const done = offer.supplier_profiles?.completed_projects || 0
              return done > 0 ? `${done} avslutade uppdrag` : <No>Inga ännu</No>
            })}
            {row('Kontroller', offer => (
              <span className="grid gap-1">
                {offer.supplier_profiles?.is_verified ? <Yes>Verifierad</Yes> : <No>Ej verifierad</No>}
                {offer.supplier_profiles?.has_fskatt ? <Yes>F-skatt</Yes> : <No>F-skatt ej kontrollerad</No>}
                {offer.supplier_profiles?.credit_check_passed ? <Yes>Kreditkontroll</Yes> : <No>Ingen kreditkontroll</No>}
              </span>
            ))}
            {row('Underlag', offer => (
              <span className="grid gap-1">
                <span className="line-clamp-2 font-medium">{offer.title}</span>
                {offer.attachment_url ? <span className="inline-flex items-center gap-1 text-muted-foreground"><Paperclip className="h-3.5 w-3.5" aria-hidden="true" />Bilaga finns</span> : null}
                <button type="button" onClick={() => onShowOffer(offer.id)} className="w-fit text-left font-medium text-primary underline underline-offset-4">Läs hela offerten</button>
              </span>
            ))}
            <tr className="border-t border-border">
              <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-4 text-left md:px-4"><span className="sr-only">Val</span></th>
              {columns.map(offer => (
                <td key={offer.id} className="px-3 py-4 align-top md:px-4">
                  <span className="flex flex-col gap-2">
                    <Button size="sm" disabled={disabled || offer.status !== 'pending'} onClick={() => onAccept(offer)} aria-label={`Välj ${agencyName(offer)}`}>
                      <Check className="mr-1 h-4 w-4" aria-hidden="true" />Välj byrån
                    </Button>
                    <Button asChild size="sm" variant="outline">
                      <Link to={chatLink('buyer', projectId, offer.supplier_id)} aria-label={`Ställ en fråga till ${agencyName(offer)}`}>
                        <MessageCircle className="mr-1 h-4 w-4" aria-hidden="true" />Ställ en fråga
                      </Link>
                    </Button>
                  </span>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      </div>
    </section>
  )
}
