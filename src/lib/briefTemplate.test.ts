import { describe, expect, it } from 'vitest'
import { buildBrief, emptyBrief, missingFields } from './briefTemplate'

describe('buildBrief', () => {
  it('marks every empty field so the reader sees what is missing', () => {
    const text = buildBrief(emptyBrief())
    expect(text).toContain('# Kravspecifikation: ny webbplats')
    expect(text.match(/\[Fyll i\]/g)!.length).toBe(11)
    expect(missingFields(emptyBrief())).toBe(10)
  })

  it('writes the answers and chosen features into the brief', () => {
    const text = buildBrief({ ...emptyBrief(), company: 'Bageri i Linköping', features: ['Webbshop', 'Nyhetsbrev'], budget: '40 000 kr' })
    expect(text).toContain('Bageri i Linköping')
    expect(text).toContain('- Webbshop\n- Nyhetsbrev')
    expect(text).toContain('Budget: 40 000 kr')
  })

  it('trims whitespace and treats blank answers as missing', () => {
    expect(buildBrief({ ...emptyBrief(), goal: '   ' })).toContain('## Mål med webbplatsen\n[Fyll i]')
  })
})
