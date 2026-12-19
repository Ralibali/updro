import type { PropsWithChildren } from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminDashboard from './AdminDashboard'
import AdminSuppliers from './AdminSuppliers'

const { request } = vi.hoisted(() => ({ request: vi.fn<typeof fetch>() }))
vi.mock('@/integrations/supabase/client', async () => {
  const { createClient } = await import('@supabase/supabase-js')
  return {
    supabase: createClient('https://fixture.invalid', 'test', {
      global: { fetch: request },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    }),
  }
})
vi.mock('@/components/DashboardLayout', () => ({ default: ({ children }: PropsWithChildren) => <main>{children}</main> }))
vi.mock('@/components/admin/MarketplaceHealthPanel', () => ({ default: () => null }))

function agency(name: string, verified: boolean | null) {
  return { id: name, slug: name, is_verified: verified, org_number: '1234', has_fskatt: true, profiles: { company_name: name } }
}

let agencies: ReturnType<typeof agency>[]
let writes: Array<{ url: URL; body: Record<string, unknown> }>

beforeEach(() => {
  agencies = [agency('Första', false), agency('Äldre', null), agency('Klar', true)]
  writes = []
  request.mockReset()
  request.mockImplementation(async (input, init) => {
    const url = new URL(String(input))
    const response = (data: unknown) => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } })
    if (init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body))
      writes.push({ url, body })
      const row = agencies.find(item => url.searchParams.get('id') === 'eq.' + item.id)
      const condition = url.searchParams.get('is_verified')
      if (!row || (condition && condition !== 'is.' + row.is_verified)) return response([])
      Object.assign(row, body)
      return response([{ id: row.id }])
    }
    if (init?.method === 'POST' && url.pathname.endsWith('/notifications')) {
      writes.push({ url, body: JSON.parse(String(init.body)) })
      return new Response(null, { status: 201 })
    }
    if (init?.method === 'GET' && url.pathname.endsWith('/supplier_profiles')) {
      return response(url.searchParams.get('is_verified') === 'not.is.true'
        ? agencies.filter(item => item.is_verified !== true) : agencies)
    }
    throw new Error('Unexpected request: ' + init?.method + ' ' + url.pathname)
  })
})

afterEach(cleanup)

function mount(path = '/admin/byraer?verifiering=vantar') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
  client.setQueryData(['admin-overview'], { unverifiedSuppliers: 2, recentUsers: [], recentProjects: [] })
  client.setQueryData(['admin-content-status'], [0, 0, 0])
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/byraer" element={<AdminSuppliers />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

async function openReview(name: string) {
  const row = await screen.findByRole('row', { name: new RegExp(name) })
  fireEvent.click(within(row).getByRole('button', { name: 'Granska' }))
  return screen.getByRole('dialog', { name: 'Granska ' + name })
}

describe('agency verification', () => {
  it('opens the dashboard queue, includes unset verification and switches back to all agencies', async () => {
    mount('/admin')
    fireEvent.click(await screen.findByRole('link', { name: /Byråer att verifiera/ }))
    expect(await screen.findByText('Äldre')).toBeInTheDocument()
    expect(screen.getByText('Första')).toBeInTheDocument()
    expect(screen.queryByText('Klar')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Verifiering' })).toHaveValue('vantar')
    const queueUrl = new URL(String(request.mock.calls[0]![0]))
    expect(queueUrl.searchParams.get('order')).toBe('created_at.asc,id.asc')
    fireEvent.change(screen.getByRole('combobox', { name: 'Verifiering' }), { target: { value: 'alla' } })
    expect(await screen.findByText('Klar')).toBeInTheDocument()
  })

  it('removes a verified agency from the queue and sends its notice once', async () => {
    mount()
    const dialog = await openReview('Äldre')
    fireEvent.click(within(dialog).getByRole('switch', { name: 'Verifierad byrå' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Spara ändringar' }))
    await waitFor(() => expect(screen.queryByText('Äldre')).not.toBeInTheDocument())
    expect(writes.map(write => write.body)).toEqual([
      { is_verified: true }, expect.objectContaining({ user_id: 'Äldre', type: 'supplier_verified' }),
    ])
    expect(writes[0]!.url.searchParams.get('is_verified')).toBe('is.null')
  })

  it('preserves existing checks and sends no verification notice for contact edits', async () => {
    mount()
    const dialog = await openReview('Första')
    fireEvent.change(within(dialog).getByLabelText('Organisationsnummer'), { target: { value: '5678' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Spara ändringar' }))
    await screen.findByText('5678')
    expect(writes.map(write => write.body)).toEqual([{ org_number: '5678' }])
  })

  it('does not notify again when another administrator already verified the agency', async () => {
    mount()
    const dialog = await openReview('Första')
    agencies[0]!.is_verified = true
    fireEvent.click(within(dialog).getByRole('switch', { name: 'Verifierad byrå' }))
    fireEvent.click(within(dialog).getByRole('button', { name: 'Spara ändringar' }))
    await waitFor(() => expect(screen.queryByText('Första')).not.toBeInTheDocument())
    expect(writes).toHaveLength(1)
    expect(writes[0]!.url.searchParams.get('is_verified')).toBe('is.false')
  })
})
