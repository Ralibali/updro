import { Input } from '@/components/ui/input'
import { compareMeasure, maxExcerptLength, months, reviewExcerpt, reviewOffer } from '@/lib/quoteReview'

export const blankTerms = () => ({ extras: '', contract: '', notice: '', excerpt: '' })
type Terms = ReturnType<typeof blankTerms>
type Parsed = ReturnType<typeof reviewOffer>
const format = new Intl.NumberFormat('sv-SE')
const fields = [
  { key: 'extras', label: 'Övriga avgifter första året (kr)' },
  { key: 'contract', label: 'Bindningstid (månader)' },
  { key: 'notice', label: 'Uppsägningstid (månader)' },
] as const

export function QuoteReviewFields({ index, terms, review, setField, invalidExtras }: {
  index: number
  terms: Terms
  review: Parsed
  setField: (key: keyof Terms, value: string) => void
  invalidExtras: boolean
}) {
  const signals = reviewExcerpt(terms.excerpt)
  return (
    <div className="mt-4 border-t pt-4">
      {fields.map(({ key, label }) => {
        const id = `quote-${index}-${key}`
        const invalid = key === 'extras' ? invalidExtras : !!terms[key].trim() && months(terms[key]) === null
        return (
          <div className="mb-3" key={key}>
            <label htmlFor={id} className="text-sm font-medium">{label}</label>
            <Input id={id} value={terms[key]} inputMode="numeric" className="mt-1"
              aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
              onChange={event => setField(key, event.target.value)} />
            {invalid && <p id={`${id}-error`} className="mt-1 text-sm text-destructive">
              {key === 'extras' ? 'Ange 0 till 999 999 999 999 hela kronor.' : 'Ange 0 till 120 hela månader.'}
            </p>}
          </div>
        )
      })}
      <p className="text-sm text-muted-foreground">Första året med angivna tillägg</p>
      <output className="font-semibold" aria-label="Årskostnad med tillägg">
        {review.year === null ? 'Kostnader saknas' : `${format.format(review.year)} kr`}
      </output>
      {review.beyondYear !== null && review.beyondYear > 0 && (
        <p className="mt-2 text-sm">Efter år ett återstår {format.format(review.beyondYear)} kr i bundna månadsavgifter vid oförändrat pris.</p>
      )}
      {review.questions.length > 0 && (
        <div className="mt-4 text-sm">
          <p className="font-semibold">Fråga byrån</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">{review.questions.map(question => <li key={question}>{question}</li>)}</ul>
        </div>
      )}
      <label className="mt-4 block text-sm font-medium" htmlFor={`quote-${index}-excerpt`}>Granska villkorstext (valfritt)</label>
      <textarea id={`quote-${index}-excerpt`} className="mt-1 min-h-24 w-full rounded-md border border-input bg-background p-3 text-base md:text-sm"
        value={terms.excerpt} onChange={event => setField('excerpt', event.target.value)}
        autoComplete="off" spellCheck={false} translate="no" data-private="" data-clarity-mask="true"
        aria-describedby="quote-privacy" maxLength={maxExcerptLength} />
      {terms.excerpt && <button type="button" className="mt-1 text-sm underline underline-offset-2"
        onClick={() => setField('excerpt', '')}>Rensa villkorstext</button>}
      {terms.excerpt.length === maxExcerptLength && <p className="text-sm">Textfältet är fullt. Kontrollera att slutet kom med.</p>}
      {terms.excerpt.trim() && (signals.length > 0 ? (
        <ul className="mt-2 space-y-3 text-sm">
          {signals.map(({ title, line, question }) => (
            <li key={title}><strong>{title} · rad {line}</strong><br />{question}</li>
          ))}
        </ul>
      ) : <p className="text-sm">Inga sökord hittades. Läs ändå igenom vilka kostnader som ingår.</p>)}
    </div>
  )
}

export function QuoteReviewSummary({ names, reviews, contracts, notices }: {
  names: string[]
  reviews: Parsed[]
  contracts: (number | null)[]
  notices: (number | null)[]
}) {
  const price = compareMeasure(reviews.map(review => review.year), names)
  const durations = [
    { label: 'Bindningstiden', comparison: compareMeasure(contracts, names) },
    { label: 'Uppsägningstiden', comparison: compareMeasure(notices, names) },
  ]
  return (
    <div role="status" className="mt-5 space-y-2">
      <h3 className="font-semibold">Med angivna tillägg</h3>
      <p>{!price ? 'Fyll i kostnaderna för alla offerter för att jämföra årspriserna.'
        : price.gap === 0 ? 'Alla har samma årspris med tillägg.'
          : `${price.low} kostar ${format.format(price.gap)} kr mindre första året än ${price.high}.`}</p>
      {durations.map(({ label, comparison }) => (
        <p key={label}>{label} {!comparison ? 'är inte angiven för alla offerter.'
          : comparison.gap === 0 ? 'är lika lång för alla offerter.'
            : `är ${comparison.gap} ${comparison.gap === 1 ? 'månad' : 'månader'} längre för ${comparison.high} än för ${comparison.low}.`}</p>
      ))}
    </div>
  )
}
