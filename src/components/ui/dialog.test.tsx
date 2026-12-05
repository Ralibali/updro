import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from './dialog'

describe('Dialog keyboard and screen reader controls', () => {
  it('names the close action in Swedish and restores focus to its trigger', async () => {
    render(<Dialog><DialogTrigger>Öppna detaljer</DialogTrigger><DialogContent><DialogTitle>Detaljer</DialogTitle><DialogDescription>Information om uppdraget.</DialogDescription></DialogContent></Dialog>)
    const trigger = screen.getByRole('button', { name: 'Öppna detaljer' })
    trigger.focus()
    fireEvent.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Detaljer' })
    expect(dialog).toHaveAccessibleDescription('Information om uppdraget.')
    fireEvent.click(screen.getByRole('button', { name: /^Stäng$/ }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(trigger).toHaveFocus()
  })
})
