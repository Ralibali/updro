import type { ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, useLocation } from '@/test/router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NotificationBell from './NotificationBell'

const mocks = vi.hoisted(() => ({
  load: vi.fn(), save: vi.fn(), writeFilters: vi.fn(),
  realtime: {} as Record<string, (payload: { new: Record<string, unknown> }) => void>,
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: { id: 'buyer-1' } }) }))
vi.mock('@/components/ui/popover', () => ({
  Popover: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: ReactNode }) => <>{children}</>,
  PopoverContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => {
      const read = { eq: () => read, order: () => read, limit: () => mocks.load() }
      const write = {
        eq: (column: string, value: string) => { mocks.writeFilters(column, value); return write },
        then: (resolve: (value: unknown) => unknown, reject: (error: unknown) => unknown) => mocks.save().then(resolve, reject),
      }
      return { select: () => read, update: () => write }
    },
    channel: () => {
      const channel = {
        on: (_type: string, filter: { event: string }, callback: (payload: { new: Record<string, unknown> }) => void) => {
          mocks.realtime[filter.event] = callback
          return channel
        },
        subscribe: () => channel,
      }
      return channel
    },
    removeChannel: vi.fn(),
  },
}))

const notice = { id: 'notice-1', title: 'En ny offert', message: 'Läs förslaget', link: '/dashboard/buyer/uppdrag/project-1', is_read: false, created_at: '2026-12-05T12:00:00Z', type: 'offer' }
function RouteState() { return <output data-testid="current-path">{useLocation().pathname}</output> }
function visit() { return render(<MemoryRouter><NotificationBell /><RouteState /></MemoryRouter>) }

beforeEach(() => {
  mocks.load.mockReset().mockResolvedValue({ data: [notice], error: null })
  mocks.save.mockReset().mockResolvedValue({ error: null })
  mocks.writeFilters.mockReset()
  mocks.realtime = {}
})
afterEach(cleanup)

describe('notification recovery and navigation', () => {
  it('clears the unread badge when a conversation marks its notice read elsewhere', async () => {
    visit()
    expect(await screen.findByRole('button', { name: 'Notiser (1 olästa)' })).toBeVisible()
    act(() => mocks.realtime["UPDATE"]!({ new: { ...notice, is_read: true } }))
    expect(screen.getByRole('button', { name: 'Notiser' })).toBeVisible()
    expect(screen.getByRole('button', { name: /En ny offert/ })).toBeVisible()
    expect(mocks.save).not.toHaveBeenCalled()
    expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/$/)
  })

  it('does not replace recent notices with an older notice updated in another view', async () => {
    visit()
    await screen.findByRole('button', { name: /En ny offert/ })
    act(() => mocks.realtime["UPDATE"]!({ new: { ...notice, id: 'older-notice', title: 'Äldre meddelande', is_read: true } }))
    expect(screen.getByRole('button', { name: 'Notiser (1 olästa)' })).toBeVisible()
    expect(screen.queryByText('Äldre meddelande')).not.toBeInTheDocument()
  })

  it('distinguishes a failed fetch from an empty inbox and lets the user retry', async () => {
    mocks.load.mockRejectedValueOnce(new TypeError('Network unavailable'))
    visit()
    expect(await screen.findByRole('alert')).toHaveTextContent('Notiserna kunde inte hämtas')
    expect(screen.queryByText('Inga notiser ännu')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Försök igen' }))
    expect(await screen.findByRole('button', { name: /En ny offert/ })).toBeVisible()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('does not pretend a failed update succeeded and retries with the current account filter', async () => {
    mocks.save.mockRejectedValueOnce(new TypeError('Offline'))
    visit()
    fireEvent.click(await screen.findByRole('button', { name: /En ny offert/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Försök igen')
    expect(screen.getByRole('button', { name: 'Notiser (1 olästa)' })).toBeVisible()
    expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/$/)
    fireEvent.click(screen.getByRole('button', { name: /En ny offert/ }))
    await waitFor(() => expect(screen.getByTestId('current-path')).toHaveTextContent(notice.link))
    expect(mocks.writeFilters).toHaveBeenCalledWith('id', notice.id)
    expect(mocks.writeFilters).toHaveBeenCalledWith('user_id', 'buyer-1')
    expect(screen.getByRole('button', { name: 'Notiser' })).toBeVisible()
  })

  it.each(['javascript:alert(1)', '//outside.example/path', '/\\outside.example/path'])('refuses an unsafe notification destination: %s', async link => {
    mocks.load.mockResolvedValue({ data: [{ ...notice, link }], error: null })
    visit()
    fireEvent.click(await screen.findByRole('button', { name: /En ny offert/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('ogiltig')
    expect(mocks.save).not.toHaveBeenCalled()
    expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/$/)
  })

  it('does not navigate on a delayed response after the account control unmounts', async () => {
    let finish!: (value: { error: null }) => void
    mocks.save.mockReturnValue(new Promise(resolve => { finish = resolve }))
    const view = visit()
    fireEvent.click(await screen.findByRole('button', { name: /En ny offert/ }))
    await waitFor(() => expect(mocks.save).toHaveBeenCalledOnce())
    view.rerender(<MemoryRouter><RouteState /></MemoryRouter>)
    await act(async () => { finish({ error: null }) })
    expect(screen.getByTestId('current-path')).toHaveTextContent(/^\/$/)
  })
})
