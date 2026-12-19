import { useState } from 'react'
import { Link, useSearchParams } from '@/lib/router-compat'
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
    <div className="workspace-page">
      <header className="workspace-header">
        <h1 className="workspace-title">Mina uppdrag</h1>
        {(projects.length > 0 || isError) && <Button asChild className="workspace-pill workspace-pill--lime"><Link to="/publicera"><Plus className="h-4 w-4" aria-hidden="true" />Nytt uppdrag</Link></Button>}
      </header>
      {isPending ? <p role="status">Hämtar dina uppdrag…</p> : isError ? (
        <div role="alert" className="workspace-card workspace-card--white space-y-3"><p>Dina uppdrag kunde inte hämtas.</p>
          <Button variant="outline" className="workspace-pill" onClick={() => void refetch()}>Försök igen</Button></div>
      ) : projects.length === 0 ? (
        <div className="workspace-empty-state"><p className="workspace-empty-title">Du har inga uppdrag ännu.</p>
          <Button asChild className="workspace-pill workspace-pill--lime"><Link to="/publicera">Publicera ditt första uppdrag</Link></Button></div>
      ) : <>
        <div role="group" aria-label="Filtrera uppdrag" className="workspace-filter-pills mb-6">
          {filters.map(([key, label]) => <Button key={key} variant="ghost" className="workspace-filter-chip"
            aria-pressed={filter === key} onClick={() => showFilter(key)}>{label}</Button>)}
        </div>
        {visible.length ? <ul className="space-y-3">{visible.map(project => <BuyerProjectRow key={project.id} project={project} openOffers={filter === 'beslut'} onRemove={setTarget} />)}</ul> :
          <div className="workspace-empty-state"><p role="status">Inga uppdrag i det här urvalet.</p>
            <Button className="workspace-pill mt-4" variant="outline" onClick={() => showFilter('alla')}>Visa alla uppdrag</Button></div>}
      </>}
      <ProjectRemoveDialog project={target} offers={{ total: target?.offers.length ?? 0,
        pending: target?.offers.filter(o => o.status === 'pending').length ?? 0, accepted: !!target?.offers.some(o => o.status === 'accepted') }}
        onOpenChange={open => { if (!open) setTarget(null) }} onDeleted={() => void refetch()} onClosed={() => void refetch()} />
    </div>
  )
}
