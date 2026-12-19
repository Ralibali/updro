import { createClient } from '@supabase/supabase-js'
import { describe, expect, it, vi } from 'vitest'
import type { Database } from '@/integrations/supabase/types'
import { notificationRecipientIds } from './adminNotifications'

const fixture = (request: typeof fetch) => createClient<Database>('https://fixture.invalid', 'test', {
  global: { fetch: request }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

describe('notification recipients', () => {
  it('previews the complete filtered audience even when the server returns fewer rows than requested', async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async input => {
      const url = new URL(String(input))
      expect(url.searchParams.get('role')).toBe('eq.supplier')
      const followingPage = url.searchParams.get('id') === 'gt.agency-2'
      return new Response(JSON.stringify(followingPage ? [{ id: 'agency-3' }] : [{ id: 'agency-1' }, { id: 'agency-2' }]), {
        headers: { 'Content-Type': 'application/json', 'Content-Range': followingPage ? '0-0/1' : '0-1/3' },
      })
    })
    expect(await notificationRecipientIds(fixture(request), 'suppliers', '')).toEqual(['agency-1', 'agency-2', 'agency-3'])
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('rejects a partial audience when a later page fails', async () => {
    const request = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ id: 'agency-1' }]), { headers: { 'Content-Type': 'application/json', 'Content-Range': '0-0/2' } }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'denied' }), { status: 403, headers: { 'Content-Type': 'application/json' } }))
    await expect(notificationRecipientIds(fixture(request), 'all', '')).rejects.toBeTruthy()
  })

  it('looks up only the selected account for a single recipient', async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ id: 'buyer-1' }]), { headers: { 'Content-Type': 'application/json' } }))
    expect(await notificationRecipientIds(fixture(request), 'single', ' Buyer@Example.test ')).toEqual(['buyer-1'])
    expect(new URL(String(request.mock.calls[0]![0])).searchParams.get('email')).toBe('eq.buyer@example.test')
  })
})
