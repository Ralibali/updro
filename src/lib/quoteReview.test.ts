import { describe, expect, it } from 'vitest'
import { compareMeasure, months, reviewExcerpt, reviewOffer } from './quoteReview'

describe('quote analysis', () => {
  it('accepts explicit zero but leaves missing and malformed terms unknown', () => {
    expect(['0', '120', '', '  ', '1.2', '-1', '121', '1e2'].map(months)).toEqual([0, 120, null, null, null, null, null, null])
  })

  it('accounts for ties and absent fees without assigning a winner', () => {
    const names = ['A', 'B', 'C']
    expect(compareMeasure([1, 1, 5], names)).toEqual({ low: 'A och B', high: 'C', gap: 4 })
    expect(compareMeasure([1, 1, null], names)).toBeNull()
    expect(compareMeasure([0, 0, 0], names)?.gap).toBe(0)
  })

  it('preserves explicit zero and does not infer extra months from notice alone', () => {
    expect(reviewOffer({ baseYear: 0, monthly: 0, extras: 0, contract: 0, notice: 3 }))
      .toEqual({ year: 0, beyondYear: 0, questions: [] })
    expect(reviewOffer({ baseYear: null, monthly: null, extras: 100, contract: 24, notice: 3 }))
      .toMatchObject({ year: null, beyondYear: null })
  })

  it('skips explicit denials of extra charges while retaining other clauses', () => {
    expect(reviewExcerpt('Inga extra avgifter tillkommer.')).toEqual([])
    expect(reviewExcerpt('Inga extra avgifter tillkommer. Support debiteras separat.')
      .map(topic => topic.title)).toEqual(['Tillägg', 'Licenser och drift'])
  })

  it('returns the first matching line per topic without echoing pasted content', () => {
    const findings = reviewExcerpt('Privat referens 12345\r\nTimpris 900 kr/h\r\nTimpris 950 kr/h\r\nPrisjustering och flytt.')
    expect(findings.map(({ title, line }) => [title, line])).toEqual([
      ['Löpande arbete', 2], ['Prisändring', 4], ['Överlämning', 4],
    ])
    expect(JSON.stringify(findings)).not.toContain('12345')
    expect(reviewExcerpt('Allt klart')).toEqual([])
  })
})
