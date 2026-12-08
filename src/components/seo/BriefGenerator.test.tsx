import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import BriefGenerator from './BriefGenerator'

describe('BriefGenerator', () => {
  it('updates the brief as the user types and ticks features', () => {
    render(<MemoryRouter><BriefGenerator /></MemoryRouter>)
    fireEvent.change(screen.getByLabelText('Företag och verksamhet'), { target: { value: 'Cykelverkstad' } })
    fireEvent.click(screen.getByLabelText('Bokning av tider'))
    const out = screen.getByLabelText('Kravspecifikation att kopiera') as HTMLTextAreaElement
    expect(out.value).toContain('Cykelverkstad')
    expect(out.value).toContain('- Bokning av tider')
    expect(screen.getByRole('status').textContent).toContain('8 fält saknas')
  })
})
