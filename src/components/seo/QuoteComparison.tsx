import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { months, reviewOffer } from '@/lib/quoteReview'
import { blankTerms, QuoteReviewFields, QuoteReviewSummary } from './QuoteReview'

type Quote = { setup: string; monthly: string } & ReturnType<typeof blankTerms>

const fields = [
  { key: 'setup', label: 'Engångspris' },
  { key: 'monthly', label: 'Månadsavgift' },
] as const

const names = ['Offert A', 'Offert B', 'Offert C']
const blankQuote = (): Quote => ({ setup: '', monthly: '', ...blankTerms() })
const format = new Intl.NumberFormat('sv-SE')

// Users can type whole kronor or paste Swedish amounts with a thousands separator.
function kronor(value: string) {
  const amount = value.trim()
  if (!/^(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)$/.test(amount)) return null
  const parsed = Number(amount.replace(/\s/g, ''))
  return Number.isSafeInteger(parsed) && parsed <= 999_999_999_999 ? parsed : null
}

function firstYear(quote: Quote) {
  const setup = kronor(quote.setup)
  const monthly = kronor(quote.monthly)
  return setup === null || monthly === null ? null : setup + 12 * monthly
}

export default function QuoteComparison() {
  const [quotes, setQuotes] = useState<Quote[]>(() => [blankQuote(), blankQuote()])
  const [reviewing, setReviewing] = useState(false)
  const totals = quotes.map(firstYear)
  const contracts = quotes.map(quote => months(quote.contract))
  const notices = quotes.map(quote => months(quote.notice))
  const reviews = quotes.map((quote, i) => reviewOffer({
    baseYear: totals[i], monthly: kronor(quote.monthly), extras: kronor(quote.extras),
    contract: contracts[i], notice: notices[i],
  }))
  const complete = totals.filter((total): total is number => total !== null)
  const difference = complete.length === quotes.length ? Math.max(...complete) - Math.min(...complete) : null

  function update(index: number, field: keyof Quote, value: string) {
    setQuotes(current => current.map((quote, i) => i === index ? { ...quote, [field]: value } : quote))
  }

  return (
    <div className="max-w-4xl rounded-2xl border bg-card p-5 sm:p-8">
      <h2 className="font-display text-2xl font-bold">Räkna på dina offerter</h2>
      <p id="quote-instructions" className="mt-2 text-muted-foreground">
        Ange hela kronor exklusive moms. Räkna med tolv lika stora månadsavgifter.
        Skriv 0 om en avgift saknas och lämna rutan tom om priset är okänt.
      </p>
      <Button type="button" className="mt-4 whitespace-normal h-auto" variant="outline"
        aria-expanded={reviewing} aria-controls="quote-cards" onClick={() => setReviewing(value => !value)}>
        {reviewing ? 'Visa bara grundpriser' : 'Granska tillägg och villkor'}
      </Button>
      {reviewing && (
        <div className="mt-3 space-y-2 text-sm text-muted-foreground">
          <p>Summera avgifter som saknas i grundpriset för tolv månader. Skriv 0 bara om du vet att inget tillkommer. Lämna okända belopp och tider tomma.</p>
          <p id="quote-privacy">Klistra gärna in ett kort utdrag utan namn eller känsliga uppgifter. Verktyget söker efter ord i din webbläsare och visar frågor att följa upp. Kontrollera villkoren själv och fyll i beloppen manuellt.</p>
        </div>
      )}
      <div id="quote-cards" className={`mt-6 grid gap-4 ${quotes.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
        {quotes.map((quote, index) => (
          <fieldset key={index} className="min-w-0 rounded-xl border p-4" aria-describedby="quote-instructions">
            <legend className="px-1 font-semibold">{names[index]}</legend>
            {fields.map(({ key, label }) => {
              const id = `quote-${index}-${key}`
              const invalid = quote[key].trim() !== '' && kronor(quote[key]) === null
              return (
                <div key={key} className="mb-3">
                  <label htmlFor={id} className="text-sm font-medium">{label} (kr)</label>
                  <Input id={id} value={quote[key]} inputMode="numeric" className="mt-1"
                    aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                    onChange={event => update(index, key, event.target.value)} />
                  {invalid && <p id={`${id}-error`} className="mt-1 text-sm text-destructive">Ange ett helt belopp mellan 0 och 999 999 999 999 kr.</p>}
                </div>
              )
            })}
            <div className="border-t pt-3">
              <p className="text-sm text-muted-foreground">{reviewing ? 'Grundpris första året' : 'Första året'}</p>
              <output aria-label={`Första året för ${names[index]}`} className="font-semibold">
                {totals[index] === null ? 'Inväntar båda beloppen' : `${format.format(totals[index])} kr`}
              </output>
            </div>
            {reviewing && <QuoteReviewFields index={index} terms={quote} review={reviews[index]}
              setField={(key, value) => update(index, key, value)}
              invalidExtras={!!quote.extras.trim() && kronor(quote.extras) === null} />}
          </fieldset>
        ))}
      </div>
      <Button type="button" variant="outline" className="mt-4" onClick={() => setQuotes(current =>
        current.length === 2 ? [...current, blankQuote()] : current.slice(0, 2))}>
        {quotes.length === 2 ? 'Lägg till offert C' : 'Ta bort offert C'}
      </Button>
      {reviewing ? (
        <QuoteReviewSummary names={names.slice(0, quotes.length)} reviews={reviews} contracts={contracts} notices={notices} />
      ) : (
        <p role="status" className="mt-5 font-medium">
          {difference === null ? '' : difference === 0 ? 'Offerterna kostar lika mycket första året.'
            : `Skillnaden mellan högsta och lägsta årskostnaden är ${format.format(difference)} kr.`}
        </p>
      )}
      {!reviewing && quotes.some(quote => quote.extras.trim()) && (
        <p className="text-sm text-muted-foreground">Den här vyn visar grundpriser utan dina angivna tillägg.</p>
      )}
    </div>
  )
}
