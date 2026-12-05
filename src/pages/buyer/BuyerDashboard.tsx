import { Link } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import BuyerProjectRow from '@/components/buyer/BuyerProjectRow'
import PushNotificationCard from '@/components/shared/PushNotificationCard'
import { useAuth } from '@/hooks/useAuth'
import { useBuyerProjects } from '@/hooks/useBuyerProjects'
import { buyerDecisions } from '@/lib/buyerProjects'

const projectList = '/dashboard/buyer/uppdrag'

export default function BuyerDashboard() {
  const { profile, user } = useAuth()
  const { data: projects = [], isPending, isError, refetch } = useBuyerProjects(user?.id)
  const decisions = buyerDecisions(projects)
  const active = projects.filter(project => project.status === 'active').length
  const pending = decisions.reduce((sum, item) => sum + item.count, 0)

  return (
    <div className="max-w-5xl space-y-6">
      <header className="updro-dashboard-heading">
        <h1>Översikt{profile?.full_name ? ' för ' + profile.full_name.split(' ')[0] : ''}</h1>
        {(projects.length > 0 || isError) && <Button asChild variant="outline"><Link to="/publicera"><Plus className="mr-2 h-4 w-4" />Nytt uppdrag</Link></Button>}
      </header>
      {isPending ? <p role="status">Hämtar dina uppdrag…</p> : isError ? (
        <div role="alert" className="space-y-3 rounded-xl border p-5"><p>Dina uppdrag och offerter kunde inte hämtas.</p>
          <Button variant="outline" onClick={() => void refetch()}>Försök igen</Button></div>
      ) : projects.length === 0 ? (
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-display text-lg font-semibold">Ditt första uppdrag</h2>
          <p className="my-3 text-sm text-muted-foreground">Beskriv vad du behöver hjälp med. När byråerna svarar hittar du offerterna här.</p>
          <Button asChild><Link to="/publicera">Beskriv ditt projekt</Link></Button>
        </section>
      ) : <>
        {decisions.length > 0 && <section aria-labelledby="buyer-decisions" className="rounded-xl border border-l-4 border-l-primary bg-card p-4 sm:p-5">
          <h2 id="buyer-decisions" className="font-display text-lg font-semibold">Väntar på ditt beslut</h2>
          <ul className="mt-2 divide-y">{decisions.slice(0, 3).map(({ project, count }) => <li key={project.id}>
            <Link to={projectList + '/' + project.id + '#offerter'} className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-sm py-3 hover:underline">
              <span className="min-w-0 break-words font-medium">{project.title}</span>
              <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary">
                {count === 1 ? 'Läs offerten' : 'Jämför ' + count + ' offerter'}<ArrowRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
          </li>)}</ul>
          {decisions.length > 3 && <Link className="text-sm font-semibold text-primary underline" to={projectList + '?visa=beslut'}>Visa alla {decisions.length} uppdrag som väntar på beslut</Link>}
        </section>}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            { label: 'Öppna för offerter', count: active, url: projectList + '?visa=oppna' },
            { label: 'Offerter att besvara', count: pending, url: projectList + '?visa=beslut' },
            { label: 'Alla uppdrag', count: projects.length, url: projectList },
          ].map(metric => <Link key={metric.label} className="updro-metric hover:border-primary/50" to={metric.url}>
            <span className="text-sm text-muted-foreground">{metric.label}</span>
            <strong className="block font-display text-2xl">{metric.count}</strong>
          </Link>)}
        </div>
        <section aria-labelledby="buyer-recent">
          <div className="mb-3 flex items-center justify-between gap-3"><h2 id="buyer-recent" className="font-display text-lg font-semibold">Senaste uppdragen</h2>
            {projects.length > 3 && <Link to={projectList} className="text-sm font-medium text-primary underline">Se alla uppdrag</Link>}</div>
          <ul className="space-y-3">{projects.slice(0, 3).map(project => <BuyerProjectRow key={project.id} project={project} />)}</ul>
        </section>
      </>}
      <PushNotificationCard />
    </div>
  )
}
