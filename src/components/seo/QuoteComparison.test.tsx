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

describe('reviewing terms within the quote calculator', () => {
  function prepare() {
    render(<QuoteComparison />)
    fill('Offert A', '36 000', '500')
    fill('Offert B', '34 000', '500')
    fireEvent.click(screen.getByRole('button', { name: 'Granska tillägg och villkor' }))
    const offer = (name: string) => within(screen.getByRole('group', { name }))
    const set = (name: string, label: string, value: string) =>
      fireEvent.change(offer(name).getByLabelText(label), { target: { value } })
    return { offer, set }
  }

  it('does not rank partial costs and can reverse a first-year comparison', () => {
    const { offer, set } = prepare()
    const label = 'Övriga avgifter första året (kr)'
    set('Offert A', label, '0')
    expect(screen.queryByText(/Skillnaden mellan/)).not.toBeInTheDocument()
    expect(offer('Offert B').getByLabelText('Årskostnad med tillägg')).toHaveTextContent('Kostnader saknas')
    set('Offert B', label, '-10')
    expect(offer('Offert B').getByLabelText(label)).toHaveAttribute('aria-invalid', 'true')
    set('Offert B', label, '6 000')
    expect(screen.getByText('Offert A kostar 4 000 kr mindre första året än Offert B.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Visa bara grundpriser' }))
    expect(screen.getByText(/Skillnaden mellan/)).toHaveTextContent('2 000 kr')
    expect(screen.getByText(/utan dina angivna tillägg/)).toBeInTheDocument()
  })

  it('separates later monthly commitments and compares notice independently', () => {
    const { offer, set } = prepare()
    set('Offert A', 'Bindningstid (månader)', '24')
    set('Offert B', 'Bindningstid (månader)', '0')
    set('Offert A', 'Uppsägningstid (månader)', '1')
    set('Offert B', 'Uppsägningstid (månader)', '2')
    expect(offer('Offert A').getByText(/Efter år ett/)).toHaveTextContent('6 000 kr')
    expect(screen.getByText(/Bindningstiden är 24 månader längre för Offert A/)).toBeInTheDocument()
    expect(screen.getByText(/Uppsägningstiden är 1 månad längre för Offert B/)).toBeInTheDocument()
    set('Offert A', 'Bindningstid (månader)', '1,5')
    expect(offer('Offert A').getByLabelText('Bindningstid (månader)')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.queryByText(/Efter år ett/)).not.toBeInTheDocument()
  })

  it('flags lines locally without autofilling amounts and clears a removed quote', () => {
    const { offer, set } = prepare()
    const add = () => fireEvent.click(screen.getByRole('button', { name: 'Lägg till offert C' }))
    add()
    set('Offert C', 'Granska villkorstext (valfritt)', 'Bygge\nLICENSER tillkommer med 9 000 kr\nFörlängs årsvis.')
    expect(offer('Offert C').getByText('Licenser och drift · rad 2')).toBeInTheDocument()
    expect(offer('Offert C').getByText('Tillägg · rad 2')).toBeInTheDocument()
    expect(offer('Offert C').getByText('Avtalsperiod · rad 3')).toBeInTheDocument()
    expect(offer('Offert C').getByLabelText('Övriga avgifter första året (kr)')).toHaveValue('')
    fireEvent.click(offer('Offert C').getByRole('button', { name: 'Rensa villkorstext' }))
    expect(offer('Offert C').queryByText('Avtalsperiod · rad 3')).not.toBeInTheDocument()
    set('Offert C', 'Granska villkorstext (valfritt)', 'Dyr licens')
    fireEvent.click(screen.getByRole('button', { name: 'Ta bort offert C' }))
    add()
    expect(offer('Offert C').getByLabelText('Granska villkorstext (valfritt)')).toHaveValue('')
  })
})
