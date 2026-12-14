import type { PropsWithChildren } from 'react'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import AdminAuditLog from './AdminAuditLog'

const { request } = vi.hoisted(() => ({ request: vi.fn<typeof fetch>() }))
vi.mock('@/integrations/supabase/client', async () => {
  const { createClient } = await import('@supabase/supabase-js')
  return { supabase: createClient('https://fixture.invalid', 'test', {
    global: { fetch: request }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  }) }
})
vi.mock('./AdminDashboard', () => ({ AdminLayout: ({ children }: PropsWithChildren) => <main>{children}</main> }))

beforeEach(() => { request.mockReset() })
afterEach(cleanup)

it('renders a readable audit entry without raw contacts, payloads or record identifiers', async () => {
  request.mockImplementation(async input => {
    const url = new URL(String(input))
    const data = url.pathname.endsWith('/audit_log') ? [{
      id: 'log-id', admin_id: 'admin-id', action: 'delete_project', target_type: 'project', target_id: 'private-project-id',
      details: { title: 'Private project', status: 'rejected', guest_lead: { email: 'private@example.test', phone: '0701234567' } },
      created_at: '2026-12-14T12:00:00Z',
    }] : [{ id: 'admin-id', full_name: 'Testadministratör' }]
    return new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } })
  })
  render(<AdminAuditLog />)
  expect(await screen.findByText('Uppdrag raderat')).toBeInTheDocument()
  expect(await screen.findByText('Testadministratör')).toBeInTheDocument()
  expect(screen.getByText('Avvisat')).toBeInTheDocument()
  for (const secret of ['private@example.test', '0701234567', 'Private project', 'private-project-id', 'guest_lead']) {
    expect(document.body).not.toHaveTextContent(secret)
  }
  const profileRead = request.mock.calls.find(([input]) => new URL(String(input)).pathname.endsWith('/profiles'))
  expect(new URL(String(profileRead?.[0])).searchParams.get('select')).toBe('id,full_name')
})

it('does not report an empty log when the read failed', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ message: 'denied' }), { status: 403, headers: { 'Content-Type': 'application/json' } }))
  render(<AdminAuditLog />)
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Loggen kunde inte hämtas'))
  expect(screen.queryByText(/Inga loggposter/)).not.toBeInTheDocument()
})
