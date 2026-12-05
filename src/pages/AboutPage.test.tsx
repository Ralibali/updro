import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/components/Navbar', () => ({ default: () => <nav>Navigation</nav> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer>Updro</footer> }))
vi.mock('@/lib/seoHelpers', () => ({ setSEOMeta: vi.fn(), setJsonLd: vi.fn() }))

import AboutPage from './AboutPage'

describe('AboutPage company details', () => {
  it('exposes valid term/definition pairs without decorative siblings in the description list', () => {
    render(<MemoryRouter><AboutPage /></MemoryRouter>)
    const terms = screen.getAllByRole('term')
    const definitions = screen.getAllByRole('definition')

    expect(terms.map(term => term.textContent?.trim())).toEqual(['Organisationsnummer', 'Säte', 'Kontakt'])
    expect(definitions.map(definition => definition.textContent)).toEqual(['559272-0220', 'Linköping, Sverige', 'info@auroramedia.se'])
    terms.forEach((term, index) => {
      const group = term.parentElement!
      expect(group.parentElement?.tagName).toBe('DL')
      expect(Array.from(group.children)).toEqual([term, definitions[index]])
      expect(term.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    })
    expect(screen.getByRole('link', { name: 'info@auroramedia.se' })).toHaveAttribute('href', 'mailto:info@auroramedia.se')
  })
})
