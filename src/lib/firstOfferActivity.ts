import { supabase } from '@/integrations/supabase/client'

// Count projects, so a second or third offer never counts as another first.
// The second relationship excludes projects with an offer before this period.
async function countFirstOffers(start: number, end: number) {
  const since = new Date(start).toISOString()
  const { count, error } = await supabase.from('projects')
    .select('id, in_period:offers!inner(), earlier:offers()', { head: true, count: 'exact' })
    .gte('in_period.created_at', since).lt('in_period.created_at', new Date(end).toISOString())
    .lt('earlier.created_at', since).is('earlier', null)
  if (error) throw error
  if (count === null) throw new Error('Antalet uppdrag med en första offert saknas.')
  return count
}

export async function loadFirstOfferActivity(now = Date.now()) {
  const week = 7 * 24 * 60 * 60 * 1000
  const [current, previous] = await Promise.all([
    countFirstOffers(now - week, now),
    countFirstOffers(now - 2 * week, now - week),
  ])
  return { current, previous }
}
