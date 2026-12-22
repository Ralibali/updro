import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import SeoBreakEven from './SeoBreakEven'

it('rounds up whole customers, accepts Swedish amounts and clears stale results for invalid input', () => {
  render(<SeoBreakEven />)
  const cost = screen.getByLabelText(/Total SEO-kostnad/)
  const margin = screen.getByLabelText(/Täckningsbidrag per/)
  fireEvent.change(cost, { target: { value: '30 000' } })
  fireEvent.change(margin, { target: { value: '4 000' } })
  expect(screen.getByRole('status')).toHaveTextContent('8 nya kunder')
  fireEvent.change(margin, { target: { value: '30 000' } })
  expect(screen.getByRole('status')).toHaveTextContent('1 ny kund')
  fireEvent.change(margin, { target: { value: '0' } })
  expect(margin).toHaveAttribute('aria-invalid', 'true')
  expect(screen.getByRole('status')).toHaveTextContent('Fyll i')
  fireEvent.change(cost, { target: { value: '0' } })
  fireEvent.change(margin, { target: { value: '750' } })
  expect(screen.getByRole('status')).toHaveTextContent('0 nya kunder')
})
