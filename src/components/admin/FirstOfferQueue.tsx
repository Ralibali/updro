import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@/lib/router-compat'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { categoryLabel } from '@/lib/constants'
import { formatDate } from '@/lib/dateUtils'

const filters = ['Alla', 'Ingen byrå har låst upp', 'Minst en byrå har låst upp'] as const
type Filter = typeof filters[number]
const pageSize = 10

async function loadQueue(filter: Filter, page: number) {
  let query = supabase.from('projects')
    .select('id,title,category,created_at,offers(),attempts:unlocked_leads(),unlocked_leads(count)', { count: 'exact' })
    .eq('status', 'active').is('offers', null)
  if (filter === filters[1]) query = query.is('attempts', null)
  if (filter === filters[2]) query = query.not('attempts', 'is', null)
  const { data, count, error } = await query.order('created_at', { ascending: true, nullsFirst: false })
    .order('id').range(page * pageSize, (page + 1) * pageSize - 1)
  if (error) throw error
  return { projects: data ?? [], total: count ?? 0 }
}

export default function FirstOfferQueue() {
  const [filter, setFilter] = useState<Filter>('Alla')
  const [page, setPage] = useState(0)
  const queue = useQuery({
    queryKey: ['admin-first-offer-queue', filter, page],
    queryFn: () => loadQueue(filter, page),
  })
  return <section className="mb-5 rounded-xl border p-4" aria-labelledby="awaiting-first-offer">
    <h3 id="awaiting-first-offer" className="font-display font-semibold">Öppna uppdrag som väntar på första offerten</h3>
    <label className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      Upplåsningar
      <select className="rounded-md border bg-background p-2" value={filter} onChange={event => {
        setFilter(event.target.value as Filter)
        setPage(0)
      }}>
        {filters.map(option => <option key={option}>{option}</option>)}
      </select>
    </label>
    {queue.isPending ? <p role="status">Hämtar uppdrag…</p> : queue.isError ? (
      <div role="alert"><p>Uppdragen kunde inte hämtas.</p>
        <Button variant="outline" onClick={() => void queue.refetch()}>Försök igen</Button></div>
    ) : <>
      <p className="mt-3 text-sm text-muted-foreground" role="status">{queue.data.total} uppdrag{queue.data.total > 0 && ' · Äldst inkomna först'}</p>
      <ul className="divide-y">{queue.data.projects.map(project => {
        const unlocks = project.unlocked_leads[0]?.count ?? 0
        return <li className="py-2" key={project.id}>
          <Link className="text-primary hover:underline" to={'/admin/uppdrag?uppdrag=' + encodeURIComponent(project.id)}>{project.title || 'Uppdrag utan titel'}</Link>
          <p className="text-xs text-muted-foreground">{categoryLabel(project.category)} · {unlocks} {unlocks === 1 ? 'upplåsning' : 'upplåsningar'}{project.created_at && ' · Inkom ' + formatDate(project.created_at)}</p>
        </li>
      })}</ul>
    </>}
    {(page > 0 || (queue.data?.total ?? 0) > pageSize) && <div className="mt-3 flex items-center gap-3">
      <Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Föregående</Button>
      <span className="text-sm">Sida {page + 1}</span>
      <Button size="sm" variant="outline" disabled={(page + 1) * pageSize >= (queue.data?.total ?? 0)} onClick={() => setPage(page + 1)}>Nästa</Button>
    </div>}
  </section>
}
