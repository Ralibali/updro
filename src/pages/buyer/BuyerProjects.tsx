import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useBuyerProjects } from '@/hooks/useBuyerProjects'
import { buyerDecisions, type BuyerProject } from '@/lib/buyerProjects'
import { Button } from '@/components/ui/button'
import BuyerProjectRow from '@/components/buyer/BuyerProjectRow'
import ProjectRemoveDialog from '@/components/buyer/ProjectRemoveDialog'

const filters = [ ['alla', 'Alla'], ['beslut', 'Väntar på beslut'], ['oppna', 'Öppna för offerter'], ['granskning', 'Under granskning'] ] as const

export default function BuyerProjects() {
  const { user } = useAuth()
  const { data: projects = [], isPending, isError, refetch } = useBuyerProjects(user?.id)
  const [params, setParams] = useSearchParams()
  const filter = filters.find(([key]) => key === params.get('visa'))?.[0] || 'alla'
  const [target, setTarget] = useState<BuyerProject | null>(null)
  const visible = filter === 'beslut' ? buyerDecisions(projects).map(item => item.project)
    : filter === 'oppna' ? projects.filter(project => project.status === 'active')
    : filter === 'granskning' ? projects.filter(project => project.status === 'pending') : projects

  function showFilter(key: string) {
    setParams(previous => {
      const next = new URLSearchParams(previous)
      if (key === 'alla') next.delete('visa')
      else next.set('visa', key)
      return next
    })
  }

  return (
    <div className="max-w-4xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">Mina uppdrag</h1>
        {(projects.length > 0 || isError) && <Button asChild size="sm" variant="outline"><Link to="/publicera"><Plus className="mr-1 h-4 w-4" />Nytt uppdrag</Link></Button>}
      </header>
      {isPending ? <p role="status">Hämtar dina uppdrag…</p> : isError ? (
        <div role="alert" className="space-y-3 rounded-xl border p-5"><p>Dina uppdrag kunde inte hämtas.</p>
          <Button variant="outline" onClick={() => void refetch()}>Försök igen</Button></div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border bg-card p-6"><p className="mb-4">Du har inga uppdrag ännu.</p>
          <Button asChild><Link to="/publicera">Publicera ditt första uppdrag</Link></Button></div>
      ) : <>
        <div role="group" aria-label="Filtrera uppdrag" className="flex flex-wrap gap-2">
          {filters.map(([key, label]) => <Button key={key} size="sm" variant={filter === key ? 'default' : 'outline'}
            aria-pressed={filter === key} onClick={() => showFilter(key)}>{label}</Button>)}
        </div>
        {visible.length ? <ul className="space-y-3">{visible.map(project => <BuyerProjectRow key={project.id} project={project} openOffers={filter === 'beslut'} onRemove={setTarget} />)}</ul> :
          <div className="rounded-xl border p-5"><p role="status">Inga uppdrag i det här urvalet.</p>
            <Button className="mt-3" variant="outline" onClick={() => showFilter('alla')}>Visa alla uppdrag</Button></div>}
      </>}
      <ProjectRemoveDialog project={target} offers={{ total: target?.offers.length ?? 0,
        pending: target?.offers.filter(o => o.status === 'pending').length ?? 0, accepted: !!target?.offers.some(o => o.status === 'accepted') }}
        onOpenChange={open => { if (!open) setTarget(null) }} onDeleted={() => void refetch()} onClosed={() => void refetch()} />
    </div>
  )
}
