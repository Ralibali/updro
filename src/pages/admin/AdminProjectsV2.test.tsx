import type { PropsWithChildren } from 'react'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AdminProjectsV2 from './AdminProjectsV2'

const { load, write } = vi.hoisted(() => ({ load: vi.fn(), write: vi.fn() }))
vi.mock('@/lib/adminUppdrag', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/adminUppdrag')>(),
  loadAdminUppdrag: load,
}))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: write } }))
vi.mock('./AdminDashboard', () => ({ AdminLayout: ({ children }: PropsWithChildren) => <main>{children}</main> }))
vi.mock('@/components/admin/ProjectTipSource', () => ({ default: () => null }))
vi.mock('@/hooks/usePageTracking', () => ({ trackClick: vi.fn() }))
vi.mock('@/lib/analytics', () => ({ trackUppdragQualified: vi.fn() }))

const newest = { id: 'newest', title: 'Nytt webbprojekt', category: 'Webbutveckling', created_at: '2026-12-31T21:34:00Z', status: 'pending', offer_count: 0 }
const previous = { id: 'previous', title: 'Tidigare projekt', category: 'Grafisk design/UX', created_at: '2026-12-31T21:25:00Z', status: 'active', offer_count: 0 }
const oldLead = { id: 'old-lead', title: 'Äldre gästlead', category: 'SEO', created_at: '2026-10-30T20:30:00Z' }

beforeEach(() => {
  write.mockReset()
  load.mockReset()
  load.mockImplementation(async (_client, selectedId?: string | null) => ({
    projects: selectedId ? [newest, previous].filter(project => project.id === selectedId) : [newest, previous],
    orphanGuestLeads: selectedId ? [] : [oldLead],
    orphanError: null,
  }))
})
afterEach(cleanup)

function mount(path = '/admin/uppdrag') {
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/admin/uppdrag" element={<AdminProjectsV2 />} /></Routes></MemoryRouter>)
}

describe('administratörens uppdragslista', () => {
  it('visar de nya uppdragen först och håller äldre gästleads på en egen flik', async () => {
    mount()
    await screen.findByText('Nytt webbprojekt')
    expect(screen.queryByText('Äldre gästlead')).not.toBeInTheDocument()
    const rows = within(screen.getByRole('table')).getAllByRole('row')
    expect(rows[1]).toHaveTextContent('Nytt webbprojekt')
    expect(rows[2]).toHaveTextContent('Tidigare projekt')
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Gästleads utan uppdrag/ }), { button: 0, ctrlKey: false })
    expect(await screen.findByText('Äldre gästlead')).toBeInTheDocument()
    expect(screen.queryByText('Nytt webbprojekt')).not.toBeInTheDocument()
    fireEvent.mouseDown(screen.getByRole('tab', { name: /^Uppdrag/ }), { button: 0, ctrlKey: false })
    expect(await screen.findByText('Nytt webbprojekt')).toBeInTheDocument()
    expect(screen.queryByText('Äldre gästlead')).not.toBeInTheDocument()
    expect(write).not.toHaveBeenCalled()
  })

  it('öppnar direktlänken till gästleads utan att visa projekt', async () => {
    mount('/admin/uppdrag?vy=gastleads')
    expect(await screen.findByText('Äldre gästlead')).toBeInTheDocument()
    expect(screen.queryByText('Nytt webbprojekt')).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Gästleads utan uppdrag/ })).toHaveAttribute('aria-selected', 'true')
    expect(write).not.toHaveBeenCalled()
  })

  it('bevarar filtreringen Väntar och direktlänk till enskilt uppdrag', async () => {
    const first = mount('/admin/uppdrag?status=pending')
    expect(await screen.findByText('Nytt webbprojekt')).toBeInTheDocument()
    expect(screen.queryByText('Tidigare projekt')).not.toBeInTheDocument()
    expect(screen.queryByText('Äldre gästlead')).not.toBeInTheDocument()
    first.unmount()
    mount('/admin/uppdrag?uppdrag=newest&vy=gastleads')
    expect(await screen.findByText('Nytt webbprojekt')).toBeInTheDocument()
    expect(screen.queryByText('Äldre gästlead')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Visa alla uppdrag' })).toBeInTheDocument()
    expect(write).not.toHaveBeenCalled()
  })
})
