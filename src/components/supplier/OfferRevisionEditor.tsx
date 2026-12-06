import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { PAYMENT_PLAN_LABELS } from '@/lib/agreements'
import { formatOfferRevisionPrice, isOfferRevisionConflict, reviseOffer } from '@/lib/offerRevisions'

export type EditableOffer = {
  id: string
  supplier_id: string
  status: string
  revision: number
  title: string
  description: string
  price: number
  payment_plan: string | null
  delivery_weeks: number | null
  attachment_url: string | null
}

const fields = { title: 'Titel', description: 'Omfattning', paymentPlan: 'Betalningsmodell', price: 'Pris exkl. moms', deliveryWeeks: 'Leveranstid' }
type Field = keyof typeof fields
const fieldNames = Object.keys(fields) as Field[]
const toDraft = (offer: EditableOffer) => ({
  title: offer.title, description: offer.description,
  paymentPlan: offer.payment_plan || 'fixed', price: String(offer.price),
  deliveryWeeks: offer.delivery_weeks == null ? '' : String(offer.delivery_weeks),
})
type Draft = ReturnType<typeof toDraft>

function fieldValue(key: Field, draft: Draft) {
  if (key === 'price') return formatOfferRevisionPrice(Number(draft.price)) + (draft.paymentPlan === 'hourly' ? '/timme' : '')
  if (key === 'paymentPlan') return PAYMENT_PLAN_LABELS[draft.paymentPlan] || draft.paymentPlan
  if (key === 'deliveryWeeks') return draft.deliveryWeeks ? draft.deliveryWeeks + (Number(draft.deliveryWeeks) === 1 ? ' vecka' : ' veckor') : 'Ej angiven'
  return draft[key].trim()
}

type Props = {
  initial: EditableOffer
  current?: EditableOffer
  onRefresh: () => Promise<void>
  onClose: () => void
  onSaved: (updated: EditableOffer, newVersion: boolean) => void
  returnFocus: () => void
}

export default function OfferRevisionEditor({ initial, current, onRefresh, onClose, onSaved, returnFocus }: Props) {
  const [base, setBase] = useState(initial)
  const [draft, setDraft] = useState(() => toDraft(initial))
  const [reviewing, setReviewing] = useState(false)
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])
  const [needsRefresh, setNeedsRefresh] = useState(false)
  const [error, setError] = useState('')
  const reviewHeading = useRef<HTMLHeadingElement>(null)
  const prior = toDraft(base)
  const changed = fieldNames.filter(key => fieldValue(key, prior) !== fieldValue(key, draft))
  const closed = current?.status !== 'pending'
  const newer = current && current.revision !== base.revision
  const blocked = closed || newer || saving || needsRefresh
  const next = base.revision + 1
  const setField = (key: Field, value: string) => {
    setDraft(old => ({ ...old, [key]: value }))
    setError('')
  }

  function review(event: FormEvent) {
    event.preventDefault()
    if (blocked || !changed.length) return
    if (draft.title.trim().length < 3 || draft.description.trim().length < 20) {
      setError('Ange minst 3 tecken i titeln och 20 tecken i omfattningen.')
      return
    }
    setError('')
    setReviewing(true)
    requestAnimationFrame(() => reviewHeading.current?.focus())
  }

  function useLatest() {
    if (!current || current.status !== 'pending') return
    const latest = toDraft(current)
    for (const key of fieldNames) {
      const edited = key === 'price' || key === 'deliveryWeeks'
        ? Number(draft[key]) !== Number(prior[key])
        : draft[key].trim() !== prior[key].trim()
      if (edited) latest[key] = draft[key]
    }
    setNeedsRefresh(false)
    setBase(current)
    setDraft(latest)
    setError('')
    setReviewing(false)
  }

  async function publish() {
    if (!reviewing || blocked || inFlight.current || !changed.length) return
    inFlight.current = true
    setSaving(true)
    setError('')
    const updated = { ...base, title: draft.title.trim(), description: draft.description.trim(), price: Number(draft.price),
      payment_plan: draft.paymentPlan, delivery_weeks: draft.deliveryWeeks ? Number(draft.deliveryWeeks) : null }
    try {
      const revision = await reviseOffer({ offerId: base.id, expectedRevision: base.revision, title: updated.title,
        description: updated.description, price: updated.price, paymentPlan: draft.paymentPlan, deliveryWeeks: updated.delivery_weeks })
      if (mounted.current) onSaved({ ...updated, revision }, revision > base.revision)
    } catch (cause) {
      if (!mounted.current) return
      const conflict = isOfferRevisionConflict(cause)
      setNeedsRefresh(conflict)
      let message = 'Det gick inte att bekräfta att versionen skickades.'
      if (conflict) message = 'Offerten har ändrats.'
      else if (typeof cause === 'object' && cause && 'code' in cause && cause.code === 'P0001' && 'message' in cause && typeof cause.message === 'string') {
        message = cause.message
      }
      setError(message + ' Dina ändringar finns kvar.')
      await onRefresh()
    } finally {
      inFlight.current = false
      if (mounted.current) setSaving(false)
    }
  }

  return <Dialog open onOpenChange={open => { if (!open && !inFlight.current) onClose() }}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-1rem)] max-w-2xl overflow-y-auto rounded-2xl p-4 sm:p-6"
      onCloseAutoFocus={event => { event.preventDefault(); returnFocus() }}>
      <DialogHeader className="min-w-0 pr-8 text-left">
        <DialogTitle ref={reviewHeading} tabIndex={-1}>{reviewing ? 'Granska version ' + next : 'Revidera offert'}</DialogTitle>
        <DialogDescription className="break-words">{reviewing
          ? 'Kontrollera ändringarna innan beställaren får den nya offerten.'
          : 'Du utgår från version ' + base.revision + ' av ”' + base.title + '”.'}</DialogDescription>
      </DialogHeader>
      {closed ? <p role="alert" className="rounded-lg border p-3 text-sm">Offerten går inte längre att revidera. Dina ändringar finns kvar här.</p>
        : newer && <div role="alert" className="space-y-2 rounded-lg border p-3 text-sm"><p>Version {current.revision} har skickats medan du redigerade. Behåll dina redigerade fält och jämför med de senaste villkoren innan du skickar.</p>
          <Button type="button" variant="outline" onClick={useLatest} disabled={saving}>Utgå från version {current.revision}</Button></div>}
      {needsRefresh && !closed && !newer && <Button type="button" variant="outline" onClick={onRefresh} disabled={saving}>Hämta aktuell version</Button>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {reviewing ? <>
        <div className="min-w-0 space-y-3">
          {changed.map(key => <section key={key} aria-label={fields[key]} className="rounded-lg border p-3">
            <h3 className="text-sm font-semibold">{fields[key]}</h3>
            <dl className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
              {[prior, draft].map((values, i) => <div key={i} className="min-w-0">
                <dt className="text-xs text-muted-foreground">Version {i === 0 ? base.revision : next}</dt>
                <dd className="mt-1 whitespace-pre-wrap break-words">{fieldValue(key, values)}</dd>
              </div>)}
            </dl>
          </section>)}
        </div>
        {base.attachment_url && <p className="text-sm text-muted-foreground">Din offertbilaga följer med till den nya versionen.</p>}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={saving} onClick={() => setReviewing(false)}>Tillbaka till redigering</Button>
          <Button type="button" disabled={blocked} onClick={publish}>{saving ? 'Skickar…' : 'Skicka version ' + next}</Button>
        </div>
      </> : <form onSubmit={review} className="min-w-0 space-y-4">
        <div><Label htmlFor="revision-title">Titel</Label><Input id="revision-title" className="mt-1" value={draft.title} onChange={e => setField('title', e.target.value)} required minLength={3} maxLength={200} /></div>
        <div><Label htmlFor="revision-scope">Omfattning</Label><Textarea id="revision-scope" className="mt-1 min-h-32" value={draft.description} onChange={e => setField('description', e.target.value)} required minLength={20} maxLength={20000} /></div>
        <div><Label htmlFor="revision-plan">Betalningsmodell</Label>
          <select id="revision-plan" className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={draft.paymentPlan} onChange={e => setField('paymentPlan', e.target.value)}>
            {Object.entries(PAYMENT_PLAN_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="revision-price">{draft.paymentPlan === 'hourly' ? 'Timpris' : 'Totalpris'} (kr exkl. moms)</Label>
            <Input id="revision-price" className="mt-1" type="number" required min="0.01" max="100000000" step="0.01" value={draft.price} onChange={e => setField('price', e.target.value)} /></div>
          <div><Label htmlFor="revision-delivery">Leveranstid (veckor)</Label>
            <Input id="revision-delivery" className="mt-1" type="number" min="1" max="520" step="1" value={draft.deliveryWeeks} onChange={e => setField('deliveryWeeks', e.target.value)} /></div>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>Avbryt</Button>
          <Button type="submit" disabled={blocked || !changed.length}>Granska ändringar</Button>
        </div>
      </form>}
    </DialogContent>
  </Dialog>
}
