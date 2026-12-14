import type { PropsWithChildren } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminNotifications from './AdminNotifications'

const { request, errorToast } = vi.hoisted(() => ({ request: vi.fn<typeof fetch>(), errorToast: vi.fn() }))
vi.mock('@/integrations/supabase/client', async () => {
  const { createClient } = await import('@supabase/supabase-js')
  return { supabase: createClient('https://fixture.invalid', 'test', {
    global: { fetch: request }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) }
})
vi.mock('./AdminDashboard', () => ({ AdminLayout: ({ children }: PropsWithChildren) => <main>{children}</main> }))
vi.mock('sonner', () => ({ toast: { error: errorToast, success: vi.fn() } }))

let sent: Array<unknown>
let finishSend: (response: Response) => void
let failRead: boolean

beforeEach(() => {
  sent = []
  failRead = false
  request.mockReset()
  errorToast.mockReset()
  request.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    if (init?.method === 'POST' && url.pathname.endsWith('/notifications')) {
      sent.push(JSON.parse(String(init.body)))
      return new Promise<Response>(resolve => { finishSend = resolve })
    }
    if (init?.method === 'GET' && url.pathname.endsWith('/profiles')) {
      return failRead
        ? new Response(JSON.stringify({ message: 'denied' }), { status: 403, headers: { 'Content-Type': 'application/json' } })
        : new Response(JSON.stringify([{ id: 'buyer-1' }, { id: 'agency-1' }]), { headers: { 'Content-Type': 'application/json', 'Content-Range': '0-1/2' } })
    }
    throw new Error('Unexpected request')
  })
})
afterEach(cleanup)

function prepare() {
  render(<AdminNotifications />)
  fireEvent.change(screen.getByLabelText('Titel *'), { target: { value: 'Planerad uppdatering' } })
  fireEvent.change(screen.getByLabelText('Meddelande'), { target: { value: 'Dina uppdrag finns kvar.' } })
  fireEvent.change(screen.getByLabelText('Länk (valfritt)'), { target: { value: '/dashboard' } })
  fireEvent.click(screen.getByRole('button', { name: 'Förhandsgranska notifikation' }))
}

describe('notification confirmation', () => {
  it('shows audience and exact content without sending, and cancellation preserves the draft', async () => {
    prepare()
    const preview = await screen.findByRole('alertdialog', { name: 'Granska utskicket' })
    expect(within(preview).getByText('Alla användare')).toBeInTheDocument()
    expect(within(preview).getByText('2 mottagare')).toBeInTheDocument()
    expect(within(preview).getByText('Planerad uppdatering')).toBeInTheDocument()
    expect(within(preview).getByText('Dina uppdrag finns kvar.')).toBeInTheDocument()
    expect(within(preview).getByText('Länk: /dashboard')).toBeInTheDocument()
    expect(sent).toEqual([])
    fireEvent.click(within(preview).getByRole('button', { name: 'Tillbaka och ändra' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Titel *')).toHaveValue('Planerad uppdatering')
    expect(sent).toEqual([])
  })

  it('sends the reviewed audience once, only after confirmation', async () => {
    prepare()
    const preview = await screen.findByRole('alertdialog')
    const send = within(preview).getByRole('button', { name: 'Skicka till 2 användare' })
    fireEvent.click(send)
    fireEvent.click(send)
    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toEqual(['buyer-1', 'agency-1'].map(id => ({
      user_id: id, type: 'admin_message', title: 'Planerad uppdatering', message: 'Dina uppdrag finns kvar.', link: '/dashboard',
    })))
    expect(request.mock.calls.filter(([input]) => new URL(String(input)).pathname.endsWith('/profiles'))).toHaveLength(1)
    await act(async () => { finishSend(new Response(null, { status: 201 })) })
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(screen.getByLabelText('Titel *')).toHaveValue('')
  })

  it('does not make a failed audience read available for sending', async () => {
    failRead = true
    prepare()
    await waitFor(() => expect(errorToast).toHaveBeenCalledWith('Kunde inte hämta mottagarna. Inget har skickats.'))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(sent).toEqual([])
    expect(screen.getByLabelText('Titel *')).toHaveValue('Planerad uppdatering')
  })
})
