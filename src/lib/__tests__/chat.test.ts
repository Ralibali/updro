import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ from: vi.fn() }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }))
import { belongsToConversation, chatLink, conversationKey, loadThread, mergeMessages, type ChatMessage } from '../chat'

const message = (id: string, sender: string, receiver: string, created_at: string, project = 'p1'): ChatMessage => ({
  id, project_id: project, sender_id: sender, receiver_id: receiver, content: id, is_read: false, created_at,
})

describe('chat helpers', () => {
  it('builds the same deep link as the database notice', () => {
    expect(chatLink('buyer', 'p1', 'agency')).toBe('/dashboard/buyer/chatt?project=p1&user=agency')
    expect(chatLink('supplier', 'p1', 'buyer')).toBe('/dashboard/supplier/chatt?project=p1&user=buyer')
    expect(conversationKey('p1', 'agency')).toBe('p1:agency')
  })

  it('keeps another agency’s live message out of the open thread', () => {
    expect(belongsToConversation(message('a', 'agency-a', 'buyer', 't'), 'buyer', 'agency-a', 'p1')).toBe(true)
    expect(belongsToConversation(message('b', 'buyer', 'agency-a', 't'), 'buyer', 'agency-a', 'p1')).toBe(true)
    expect(belongsToConversation(message('c', 'agency-b', 'buyer', 't'), 'buyer', 'agency-a', 'p1')).toBe(false)
    expect(belongsToConversation(message('d', 'agency-a', 'buyer', 't', 'p2'), 'buyer', 'agency-a', 'p1')).toBe(false)
  })

  it('merges sent and realtime copies of the same message once, in time order', () => {
    const first = message('m1', 'buyer', 'agency', '2026-10-31T10:00:00Z')
    const second = message('m2', 'agency', 'buyer', '2026-10-31T10:01:00Z')
    const merged = mergeMessages([second], [first, { ...second, is_read: true }])
    expect(merged.map(item => item.id)).toEqual(['m1', 'm2'])
    expect(merged[1]!.is_read).toBe(true)
  })
})

describe('chat history', () => {
  beforeEach(() => { mocks.from.mockReset() })

  function historyQuery(rows: ChatMessage[], error: Error | null = null) {
    const orders: Array<{ field: keyof ChatMessage; ascending: boolean }> = []
    const query = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      or: vi.fn().mockReturnThis(),
      order: vi.fn((field: keyof ChatMessage, options: { ascending: boolean }) => {
        orders.push({ field, ascending: options.ascending })
        return query
      }),
      limit: vi.fn(async (count: number) => ({
        data: error ? null : [...rows].sort((a, b) => {
          for (const { field, ascending } of orders) {
            const result = String(a[field]).localeCompare(String(b[field]))
            if (result) return ascending ? result : -result
          }
          return 0
        }).slice(0, count),
        error,
      })),
    }
    mocks.from.mockReturnValue(query)
  }

  it('shows the latest reply in a thread longer than 1,000 messages in chronological order', async () => {
    const rows = Array.from({ length: 1001 }, (_, index) => message(
      `m${String(index).padStart(4, '0')}`, 'agency', 'buyer',
      new Date(Date.UTC(2026, 10, 1, 0, index)).toISOString(),
    ))
    historyQuery(rows)

    const thread = await loadThread('p1', 'buyer', 'agency')

    expect(thread).toHaveLength(1000)
    expect(thread[0]!.id).toBe('m0001')
    expect(thread.at(-1)?.id).toBe('m1000')
    expect(thread.map(item => item.created_at)).toEqual(thread.map(item => item.created_at).sort())
  })

  it('keeps messages with the same timestamp in a stable order', async () => {
    historyQuery(['m2', 'm1', 'm3'].map(id => message(id, 'agency', 'buyer', '2026-10-31T10:00:00Z')))
    expect((await loadThread('p1', 'buyer', 'agency')).map(item => item.id)).toEqual(['m1', 'm2', 'm3'])
  })

  it('reports a failed history request instead of presenting it as an empty thread', async () => {
    const error = new Error('Temporary read failure')
    historyQuery([], error)
    await expect(loadThread('p1', 'buyer', 'agency')).rejects.toBe(error)
  })
})
