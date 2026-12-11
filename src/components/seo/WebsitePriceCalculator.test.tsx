import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import { budgetForEstimate, resolveWizardBudget, resolveWizardCategory } from '@/lib/wizardPrefill'
import WebsitePriceCalculator from './WebsitePriceCalculator'

describe('website estimate to project request', () => {
  it('keeps the selected ecommerce scope when the buyer asks for real offers', () => {
    render(<MemoryRouter><WebsitePriceCalculator /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Typ av projekt'), { target: { value: '3' } })
    fireEvent.change(screen.getByLabelText(/Antal sidor/), { target: { value: '12' } })
    fireEvent.click(screen.getByLabelText('Bokningssystem'))
    fireEvent.change(screen.getByLabelText('Ambitionsnivå'), { target: { value: '2' } })
    const url = new URL(screen.getByRole('link', { name: 'Få riktiga offerter gratis' }).getAttribute('href')!, 'https://updro.se')
    expect(resolveWizardCategory(null, url.searchParams.get('kategori'))).toBe('E-handel')
    expect(url.searchParams.get('beskrivning')).toContain('e-handel, cirka 12 sidor')
    expect(url.searchParams.get('beskrivning')).toContain('Bokningssystem')
    expect(url.searchParams.get('beskrivning')).toContain('Premium / skräddarsytt')
    expect(url.searchParams.get('beskrivning')).toContain('riktpriset')
    // 95 000 + 7×1 800 + 18 000 = 125 600 × 1,35 ≈ 170 000–246 000 kr, so the middle is above 150 000.
    expect(url.searchParams.get('budget')).toBe('over_150k')
  })

  it('sends the budget that holds the middle of the estimate for a five-page site with booking', () => {
    render(<MemoryRouter><WebsitePriceCalculator /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText(/Antal sidor/), { target: { value: '5' } })
    fireEvent.click(screen.getByLabelText('Bokningssystem'))
    expect(screen.getAllByText('43 000 – 62 000 kr')).toHaveLength(2)
    const url = new URL(screen.getByRole('link', { name: 'Få riktiga offerter gratis' }).getAttribute('href')!, 'https://updro.se')
    expect(url.searchParams.get('budget')).toBe('50k_150k')
    expect(screen.getByText(/budgeten förvald till 50 000 – 150 000 kr/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Till resultatet/ })).toHaveAttribute('href', '#kalkyl-resultat')
  })
})

describe('budgetForEstimate', () => {
  it.each([
    [4_000, 8_000, 'under_10k'],
    [25_000, 36_000, '10k_50k'],
    [43_000, 62_000, '50k_150k'],
    [120_000, 174_000, '50k_150k'],
    [170_000, 246_000, 'over_150k'],
  ] as const)('%i–%i kr → %s', (low, high, expected) => {
    expect(budgetForEstimate(low, high)).toBe(expected)
  })
})

describe('resolveWizardBudget', () => {
  it('accepts priced budget options and ignores unknown or invalid values', () => {
    expect(resolveWizardBudget('10k_50k')).toBe('10k_50k')
    expect(resolveWizardBudget('unknown')).toBe('')
    expect(resolveWizardBudget('{budget}')).toBe('')
    expect(resolveWizardBudget(null)).toBe('')
  })
})
