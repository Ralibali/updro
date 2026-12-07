import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { kronor } from '@/lib/kronor'

const format = new Intl.NumberFormat('sv-SE')

export default function SeoBreakEven() {
  const [costText, setCost] = useState('')
  const [marginText, setMargin] = useState('')
  const cost = kronor(costText)
  const margin = kronor(marginText)
  const invalidCost = costText !== '' && cost === null
  const invalidMargin = marginText !== '' && (margin === null || margin === 0)
  const required = cost !== null && margin !== null && margin > 0 ? Math.ceil(cost / margin) : null

  return (
    <fieldset className="mt-6 rounded-2xl border bg-card p-5 sm:p-8">
      <legend className="px-2 font-display text-xl font-bold">När täcker nya kunder din SEO-kostnad?</legend>
      <p id="seo-period" className="text-muted-foreground">
        Välj en period. Lägg ihop engångspris, månadsavgifter och egna kostnader för perioden.
        Räkna på belopp exklusive moms. Täckningsbidraget är det som återstår av kundens köp efter rörliga kostnader.
      </p>
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="seo-cost" className="text-sm font-medium">Total SEO-kostnad för perioden (kr)</label>
          <Input id="seo-cost" className="mt-1" inputMode="numeric" placeholder="30 000"
            value={costText} onChange={event => setCost(event.target.value)}
            aria-invalid={invalidCost} aria-describedby={invalidCost ? 'seo-cost-error' : 'seo-period'} />
          {invalidCost && <p id="seo-cost-error" className="mt-1 text-sm text-destructive">Ange hela kronor mellan 0 och 999 999 999 999.</p>}
        </div>
        <div>
          <label htmlFor="seo-margin" className="text-sm font-medium">Täckningsbidrag per ny kund (kr)</label>
          <Input id="seo-margin" className="mt-1" inputMode="numeric" placeholder="4 000"
            value={marginText} onChange={event => setMargin(event.target.value)}
            aria-invalid={invalidMargin} aria-describedby={invalidMargin ? 'seo-margin-error' : 'seo-period'} />
          {invalidMargin && <p id="seo-margin-error" className="mt-1 text-sm text-destructive">Ange hela kronor mellan 1 och 999 999 999 999.</p>}
        </div>
      </div>
      <output className="font-semibold" aria-live="polite">
        {required === null ? 'Fyll i båda beloppen för att räkna.' :
          `Du behöver ${format.format(required)} ${required === 1 ? 'ny kund' : 'nya kunder'} för att täcka kostnaden.`}
      </output>
    </fieldset>
  )
}
