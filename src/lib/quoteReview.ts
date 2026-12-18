// Look for passages to review, never infer agreement, duration or prices from free text.
const topics = [
  { title: 'Tillägg', pattern: /tillkommer|tillägg|extra (?:avgift|kostnad)|ingår (?:inte|ej)|(?:inte|ej) inkluderad|exkludera|debiteras (?:separat|extra)|utöver/,
    question: 'Vilka tillägg är obligatoriska och vad kostar de första året?' },
  { title: 'Licenser och drift', pattern: /licens|webbhotell|domän|hosting|drift|support/,
    question: 'Vad ingår i månadsavgiften och vad faktureras separat eller vid förnyelse?' },
  { title: 'Löpande arbete', pattern: /timpris|timtaxa|per tim|kr\s*\/\s*(?:h|tim)|löpande (?:räkning|debitering)|korrektur|ändringsrund/,
    question: 'Hur många timmar eller ändringar ingår, och kan vi sätta ett kostnadstak?' },
  { title: 'Avtalsperiod', pattern: /bindning|uppsäg|förläng|avtalsperiod|avtalstid|förnyas/,
    question: 'Vilket är sista uppsägningsdatum och vad händer om vi missar det?' },
  { title: 'Prisändring', pattern: /prisjuster|prisändr|indexregler|indexuppräk|rabatt|introduktionspris/,
    question: 'När kan priset ändras och vad blir avgiften när en eventuell rabatt upphör?' },
  { title: 'Överlämning', pattern: /flytt|överlämn|export|ägande|källkod|avveckling/,
    question: 'Vilka filer och rättigheter får vi med oss vid ett byte och vad kostar det?' },
]

export const maxExcerptLength = 12_000

export function reviewExcerpt(excerpt: string) {
  const lines = excerpt.slice(0, maxExcerptLength).toLocaleLowerCase('sv-SE').split(/\r\n?|\n/)
    // Skip common explicit denials without discarding other clauses on the same line.
    .map(line => line
      .replace(/(?:inga|utan) (?:extra )?(?:avgifter|kostnader|tillägg)(?: tillkommer)?/g, '')
      .replace(/(?:inget|utan) tillägg|tillkommer (?:inte|ej|inga)|ingår (?:inte|ej) bara/g, ''))
  return topics.flatMap(({ title, pattern, question }) => {
    const index = lines.findIndex(line => pattern.test(line))
    return index === -1 ? [] : [{ title, question, line: index + 1 }]
  })
}

export function months(value: string) {
  const input = value.trim()
  if (!/^\d{1,3}$/.test(input)) return null
  return Number(input) <= 120 ? Number(input) : null
}

type NumericOffer = {
  baseYear: number | null
  monthly: number | null
  extras: number | null
  contract: number | null
  notice: number | null
}

export function reviewOffer({ baseYear, monthly, extras, contract, notice }: NumericOffer) {
  const year = baseYear === null || extras === null ? null : baseYear + extras
  const beyondYear = contract === null || monthly === null ? null : Math.max(0, contract - 12) * monthly
  const questions: string[] = []
  if (baseYear === null) questions.push('Vad är engångspriset och den ordinarie månadsavgiften?')
  if (extras === null) questions.push('Vad tillkommer utöver grundpriset under de första tolv månaderna?')
  if (contract === null) questions.push('Hur länge är avtalet bindande?')
  if (notice === null) questions.push('Hur lång är uppsägningstiden?')
  return { year, beyondYear, questions }
}

// Only compare the same measures. Do not rank incomplete offers or break a tie by array order.
export function compareMeasure(values: (number | null)[], names: string[]) {
  const known = values.filter((value): value is number => value !== null)
  if (known.length < 2 || known.length !== values.length) return null
  const min = Math.min(...known)
  const max = Math.max(...known)
  return {
    low: names.filter((_, i) => known[i] === min).join(' och '),
    high: names.filter((_, i) => known[i] === max).join(' och '),
    gap: max - min,
  }
}
