import { useState } from 'react'
import { briefPriceFor } from '@/lib/briefPrice'
import type { LevelKey } from '@/lib/priceGuideData'
import type { BudgetRange } from '@/types'

/** Shows what the work usually costs before the buyer has to state a budget. */
const BriefPriceGuide = ({ category, budget, onBudget }: { category: string; budget: string; onBudget: (budget: BudgetRange) => void }) => {
  const [picked, setPicked] = useState<LevelKey | ''>('')
  const price = briefPriceFor(category)
  if (!price) return null
  const selectable = price.levels.every(level => level.budget)
  const rowClass = 'flex w-full flex-col gap-1 rounded-xl border bg-card px-4 py-3 text-left'

  return (
    <section aria-labelledby="brief-price-title" className="rounded-xl border bg-muted/30 p-4">
      <h2 id="brief-price-title" className="font-display text-lg font-semibold">Vad brukar det kosta?</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Riktpris för {price.service}. {selectable ? 'Välj den nivå som liknar ditt projekt, så fyller vi i budgeten.' : 'Priset gäller löpande arbete.'}
      </p>
      <ul className="mt-3 space-y-2">
        {price.levels.map(level => {
          const content = <>
            <span className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm font-semibold">{level.label}</span>
              <span className="text-sm font-semibold tabular-nums">{level.range}</span>
            </span>
            {level.includes && <span className="text-xs leading-relaxed text-muted-foreground">{level.includes}</span>}
          </>
          const active = picked === level.level && budget === level.budget
          return (
            <li key={level.level}>
              {selectable && level.budget ? (
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => { setPicked(level.level); onBudget(level.budget as BudgetRange) }}
                  className={`${rowClass} transition-colors ${active ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-primary/40'}`}
                >{content}</button>
              ) : <div className={rowClass}>{content}</div>}
            </li>
          )
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">Updros riktvärden, inte en offert. Byråernas pris kan bli lägre eller högre.</p>
    </section>
  )
}

export default BriefPriceGuide
