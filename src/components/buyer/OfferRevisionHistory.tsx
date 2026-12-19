import { useEffect, useState } from 'react'
import { PAYMENT_PLAN_LABELS } from '@/lib/agreements'
import { formatOfferPrice } from '@/lib/offerComparison'
import { loadOfferRevisions, type OfferRevision } from '@/lib/offerRevisions'
import { Button } from '@/components/ui/button'

type Terms = Pick<OfferRevision, 'price' | 'payment_plan' | 'delivery_weeks'> & {
  title?: string | null
  description?: string | null
}

function termValues(terms: Terms) {
  const weeks = terms.delivery_weeks
  return {
    Pris: formatOfferPrice({ price: terms.price, payment_plan: terms.payment_plan }),
    Betalningsmodell: PAYMENT_PLAN_LABELS[terms.payment_plan ?? ''] || terms.payment_plan || 'Ej angiven',
    Leveranstid: weeks && weeks > 0 ? `${weeks} ${weeks === 1 ? 'vecka' : 'veckor'}` : 'Ej angiven',
    Rubrik: terms.title || 'Ej angiven',
    Omfattning: terms.description || 'Ej beskriven',
  }
}

export function OfferTerms({ terms }: { terms: Terms }) {
  return <dl className="space-y-2 text-sm">
    {Object.entries(termValues(terms)).map(([label, value]) => (
      <div key={label}>
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd>
      </div>
    ))}
  </dl>
}

export default function OfferRevisionHistory({ offerId, revision }: { offerId: string; revision: number }) {
  const [history, setHistory] = useState<OfferRevision[] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [baseline, setBaseline] = useState(revision - 1)
  useEffect(() => {
    let active = true
    setHistory(null)
    loadOfferRevisions(offerId).then(rows => {
      if (active) setHistory(rows)
    }).catch(() => { if (active) setHistory([]) })
    return () => { active = false }
  }, [offerId, attempt])

  const current = history?.find(row => row.revision === revision)
  const earlier = history?.filter(row => row.revision < revision).sort((a, b) => b.revision - a.revision)
  const previous = earlier?.find(row => row.revision === baseline)
  if (!history) return <p role="status" className="text-sm text-muted-foreground">Hämtar ändringar i offerten…</p>
  if (!previous || !current || !earlier) return <div className="space-y-1 text-sm">
    <p role="alert">Versionshistoriken kunde inte läsas.</p>
    <Button variant="outline" size="sm" onClick={() => setAttempt(value => value + 1)}>Hämta historiken igen</Button>
  </div>

  const before: Record<string, string> = termValues(previous)
  const changes = Object.entries(termValues(current)).filter(([label, value]) => before[label] !== value)
  return <section aria-label={`Ändringar i version ${revision}`} className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
    <p className="font-semibold">Ändringar i version {revision}</p>
    {earlier.length > 1 ? <label className="mt-2 flex flex-wrap items-center gap-2 text-muted-foreground">
      Jämför med
      <select className="rounded-md border border-input bg-background px-2 py-1.5 text-foreground" value={baseline} onChange={event => setBaseline(Number(event.target.value))}>
        {earlier.map(row => <option key={row.revision} value={row.revision}>Version {row.revision}</option>)}
      </select>
    </label> : <p className="mt-1 text-muted-foreground">Jämfört med version {baseline}</p>}
    {changes.length ? <dl className="mt-3 space-y-3">
      {changes.map(([label, value]) => <div key={label}>
        <dt className="font-medium">{label}</dt>
        <dd className="mt-1 grid gap-2 min-[500px]:grid-cols-2">
          <div><span className="block text-xs text-muted-foreground">Version {baseline}</span><span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{before[label]}</span></div>
          <div><span className="block text-xs text-muted-foreground">Version {revision}</span><span className="whitespace-pre-wrap font-medium [overflow-wrap:anywhere]">{value}</span></div>
        </dd>
      </div>)}
    </dl> : <p className="mt-2">Villkoren är desamma i de två versionerna.</p>}
    <details key={baseline} className="mt-4 border-t border-border pt-2">
      <summary className="w-fit cursor-pointer font-medium">Visa hela version {baseline}</summary>
      <div className="mt-3"><OfferTerms terms={previous} /></div>
    </details>
  </section>
}
