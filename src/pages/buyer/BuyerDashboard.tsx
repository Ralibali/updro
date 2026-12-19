import { Link } from '@/lib/router-compat'
import { ArrowRight, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import BuyerProjectRow from '@/components/buyer/BuyerProjectRow'
import PushNotificationCard from '@/components/shared/PushNotificationCard'
import { useAuth } from '@/hooks/useAuth'
import { useBuyerProjects } from '@/hooks/useBuyerProjects'
import { buyerDecisions, buyerProjectStatus } from '@/lib/buyerProjects'

const projectList = '/dashboard/buyer/uppdrag'

export default function BuyerDashboard() {
  const { profile, user } = useAuth()
  const { data: projects = [], isPending, isError, refetch } = useBuyerProjects(user?.id)
  const decisions = buyerDecisions(projects)
  const active = projects.filter(project => project.status === 'active').length
  const pending = decisions.reduce((sum, item) => sum + item.count, 0)

  return (
    <div className="workspace-page">
      <header className="workspace-header">
        <h1 className="workspace-title">Översikt{profile?.full_name ? ' för ' + profile.full_name.split(' ')[0] : ''}</h1>
        {(projects.length > 0 || isError) && <Button asChild className="workspace-pill workspace-pill--lime"><Link to="/publicera"><Plus className="h-4 w-4" aria-hidden="true" />Nytt uppdrag</Link></Button>}
      </header>
      {isPending ? <p role="status">Hämtar dina uppdrag…</p> : isError ? (
        <div role="alert" className="workspace-card workspace-card--white space-y-3">
          <p>Dina uppdrag och offerter kunde inte hämtas.</p>
          <Button className="workspace-pill" variant="outline" onClick={() => void refetch()}>Försök igen</Button>
        </div>
      ) : projects.length === 0 ? (
        <section className="workspace-empty-state">
          <h2 className="workspace-empty-title">Ditt första uppdrag</h2>
          <p className="workspace-empty-desc">Beskriv vad du behöver hjälp med. När byråerna svarar hittar du offerterna här.</p>
          <Button asChild className="workspace-pill workspace-pill--lime"><Link to="/publicera">Beskriv ditt projekt<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
        </section>
      ) : <>
        <div className="workspace-grid-3 mb-6">
          {[
            { label: 'Öppna för offerter', count: active, url: projectList + '?visa=oppna', tone: 'workspace-card--dark' },
            { label: 'Offerter att besvara', count: pending, url: projectList + '?visa=beslut', tone: pending > 0 ? 'workspace-card--lime' : '' },
            { label: 'Alla uppdrag', count: projects.length, url: projectList, tone: '' },
          ].map(metric => (
            <Link key={metric.label} className={'workspace-card ' + metric.tone} to={metric.url}>
              <span className="workspace-stat-label block">{metric.label}</span>
              <strong className="workspace-stat-value block">{metric.count}</strong>
            </Link>
          ))}
        </div>
        <div className={decisions.length > 0 ? 'workspace-grid-2' : ''}>
          {decisions.length > 0 && (
            <section aria-labelledby="buyer-decisions" className="workspace-card workspace-card--white">
              <h2 id="buyer-decisions" className="workspace-subheading">Väntar på ditt beslut</h2>
              <ul>
                {decisions.slice(0, 3).map(({ project, count }) => (
                  <li key={project.id} className="workspace-next-step">
                    <Link to={projectList + '/' + project.id + '#offerter'} className="group flex min-w-0 flex-1 items-center justify-between gap-4">
                      <span className="min-w-0">
                        <span className="block break-words font-bold">{project.title}</span>
                        <span className="workspace-project-meta mt-1 block">{count === 1 ? 'Läs offerten' : 'Jämför ' + count + ' offerter'}</span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
              {decisions.length > 3 && <Link className="mt-5 inline-block text-sm underline underline-offset-4" to={projectList + '?visa=beslut'}>Visa alla {decisions.length} uppdrag som väntar på beslut</Link>}
            </section>
          )}
          <section aria-labelledby="buyer-recent" className={decisions.length > 0 ? 'workspace-card' : ''}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 id="buyer-recent" className="workspace-subheading mb-0">Senaste uppdragen</h2>
              {projects.length > 3 && <Link to={projectList} className="text-sm underline underline-offset-4">Se alla uppdrag</Link>}
            </div>
            <ul>
              {projects.slice(0, 3).map(project => decisions.length > 0 ? (
                <li key={project.id} className="workspace-next-step">
                  <Link to={projectList + '/' + project.id} className="group flex min-w-0 flex-1 items-center justify-between gap-4">
                    <span className="min-w-0">
                      <span className="block break-words font-bold">{project.title}</span>
                      <span className="workspace-project-meta mt-1 block">{buyerProjectStatus(project)}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </Link>
                </li>
              ) : <BuyerProjectRow key={project.id} project={project} />)}
            </ul>
          </section>
        </div>
      </>}
      <div className="mt-6"><PushNotificationCard /></div>
    </div>
  )
}
