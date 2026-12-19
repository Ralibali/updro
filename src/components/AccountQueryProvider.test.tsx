import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { expect, it, vi } from 'vitest'
import AccountQueryProvider from './AccountQueryProvider'

const identity = vi.hoisted(() => ({ id: 'first', role: 'admin' }))
vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => identity.id ? { user: { id: identity.id }, profile: { role: identity.role } } : {},
}))

function Probe() {
  const client = useQueryClient()
  const [draft, setDraft] = useState('')
  return <>
    <input aria-label="Utkast" value={draft} onChange={event => setDraft(event.target.value)} />
    <button onClick={() => client.setQueryData(['overview'], 'Första kontots översikt')}>Lagra</button>
    <output>{client.getQueryData<string>(['overview']) ?? 'Tom cache'}</output>
  </>
}

it('isolates cached results across identities and role changes without remounting public drafts', () => {
  const renderPage = () => <AccountQueryProvider><Probe /></AccountQueryProvider>
  const view = render(renderPage())
  fireEvent.click(screen.getByRole('button', { name: 'Lagra' }))
  fireEvent.change(screen.getByLabelText('Utkast'), { target: { value: 'Ett påbörjat projekt' } })
  view.rerender(renderPage())
  expect(screen.getByText('Första kontots översikt')).toBeInTheDocument()
  for (const [id, role] of [['second', 'admin'], ['second', 'buyer'], ['', '']] as const) {
    identity.id = id
    identity.role = role
    view.rerender(renderPage())
    expect(screen.getByText('Tom cache')).toBeInTheDocument()
    expect(screen.getByLabelText('Utkast')).toHaveValue('Ett påbörjat projekt')
    fireEvent.click(screen.getByRole('button', { name: 'Lagra' }))
  }
})
