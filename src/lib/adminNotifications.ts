import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/integrations/supabase/types'

export type NotificationTarget = 'all' | 'suppliers' | 'buyers' | 'single'

/** Resolve the exact audience before review. Subsequent confirmation uses these IDs unchanged. */
export async function notificationRecipientIds(client: SupabaseClient<Database>, target: NotificationTarget, email: string): Promise<string[]> {
  if (target === 'single') {
    const { data, error } = await client.from('profiles').select('id').eq('email', email.trim().toLowerCase()).limit(1)
    if (error) throw error
    return data?.map(row => row.id) || []
  }

  const ids = new Set<string>()
  let after: string | null = null
  while (true) {
    let query = client.from('profiles').select('id', { count: 'exact' }).order('id', { ascending: true }).limit(1000)
    if (target === 'suppliers') query = query.eq('role', 'supplier')
    if (target === 'buyers') query = query.eq('role', 'buyer')
    if (after) query = query.gt('id', after)
    const { data, count, error } = await query
    if (error) throw error
    if (!data || count === null || (count > 0 && data.length === 0)) throw new Error('Mottagarlistan kunde inte bekräftas.')
    data.forEach(row => ids.add(row.id))
    if (data.length >= count) return [...ids]
    const lastId = data.at(-1)?.id
    if (!lastId || (after && lastId <= after)) throw new Error('Mottagarlistan kunde inte bekräftas.')
    after = lastId
  }
}
