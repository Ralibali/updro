import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import QuoteComparison from './QuoteComparison'

function fill(offer: string, setup: string, monthly: string) {
  const card = within(screen.getByRole('group', { name: offer }))
  fireEvent.change(card.getByLabelText('Engångspris (kr)'), { target: { value: setup } })
  fireEvent.change(card.getByLabelText('Månadsavgift (kr)'), { target: { value: monthly } })
}

describe('comparing agency quotes for the first year', () => {
  it('normalizes the example over twelve months and compares all included quotes', () => {
    render(<QuoteComparison />)
    fill('Offert A', '45 000', '1 800')
    fill('Offert B', '58000', '450')
    expect(screen.getByLabelText('Första året för Offert A')).toHaveTextContent('66 600 kr')
    expect(screen.getByLabelText('Första året för Offert B')).toHaveTextContent('63 400 kr')
    expect(screen.getByText(/Skillnaden mellan/)).toHaveTextContent('3 200 kr')
    fireEvent.click(screen.getByRole('button', { name: 'Lägg till offert C' }))
    expect(screen.queryByText(/Skillnaden mellan/)).not.toBeInTheDocument()
    fill('Offert C', '55000', '0')
    expect(screen.getByText(/Skillnaden mellan/)).toHaveTextContent('11 600 kr')
    fireEvent.click(screen.getByRole('button', { name: 'Ta bort offert C' }))
    expect(screen.getByText(/Skillnaden mellan/)).toHaveTextContent('3 200 kr')
  })

  it('requires explicit zero, rejects malformed or negative prices, and handles equal totals', () => {
    render(<QuoteComparison />)
    fill('Offert A', '12000', '')
    fill('Offert B', '0', '1000')
    expect(screen.getByLabelText('Första året för Offert A')).toHaveTextContent('Inväntar båda beloppen')
    for (const value of ['-100', '1 00', '1,5']) {
      fill('Offert A', '12000', value)
      expect(within(screen.getByRole('group', { name: 'Offert A' })).getByLabelText('Månadsavgift (kr)')).toHaveAttribute('aria-invalid', 'true')
      expect(screen.queryByText(/Skillnaden mellan/)).not.toBeInTheDocument()
    }
    fill('Offert A', '12000', '0')
    expect(screen.getByText('Offerterna kostar lika mycket första året.')).toBeInTheDocument()
  })
})
