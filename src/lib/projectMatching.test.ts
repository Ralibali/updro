import { describe, expect, it } from 'vitest'
import { projectCategoryValues, scoreProjectMatch } from './projectMatching'

describe('agency category matching', () => {
  it('includes saved names, public labels and older aliases in the dashboard query', () => {
    const values = projectCategoryValues(['Webbdesign'])
    expect(values).toEqual(expect.arrayContaining(['UX/Webbdesign', 'Webbdesign', 'ux-webbdesign', 'UX / Webbdesign']))
    expect(values).not.toContain('Webbutveckling')
  })
  it('recognises a legacy project category and an unaccented spelling of the same city', () => {
    const match = scoreProjectMatch({ category: 'ux-webbdesign', city: 'Goteborg' }, { categories: ['UX/Webbdesign'], services: [] }, { city: 'Göteborg' })
    expect(match.score).toBe(70)
  })
})
