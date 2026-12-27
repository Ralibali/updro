import { describe, expect, it } from 'vitest'
import { briefPriceFor } from './briefPrice'
import { buildClientTipLink, clientTipTouch, parseClientTipCode } from './clientTip'
import { CATEGORIES } from './constants'

describe('briefPriceFor', () => {
  it('covers every category in the form with three priced levels', () => {
    for (const category of CATEGORIES) {
      const price = briefPriceFor(category)
      expect(price?.levels.map(level => level.range).filter(Boolean), category).toHaveLength(3)
      expect(price?.levels.every(level => level.includes), category).toBe(true)
    }
  })
  it('maps project prices to a budget and leaves monthly prices without one', () => {
    expect(briefPriceFor('Webbutveckling')?.levels.map(level => level.budget)).toEqual(['10k_50k', '50k_150k', '50k_150k'])
    expect(briefPriceFor('SEO')?.levels.map(level => level.budget)).toEqual(['', '', ''])
    expect(briefPriceFor('')).toBeNull()
  })
})

describe('client tip link', () => {
  it('round-trips the agency code and ignores anything else', () => {
    const code = new URL(buildClientTipLink('a1b2c3d4')).searchParams.get('tips')
    expect(parseClientTipCode(code)).toBe('a1b2c3d4')
    expect(parseClientTipCode('{keyword}')).toBe('')
    expect(parseClientTipCode(null)).toBe('')
    expect(clientTipTouch('')).toBeNull()
    expect(clientTipTouch('a1b2c3d4')).toMatchObject({ source: 'byratips', campaign: 'a1b2c3d4' })
  })
})
