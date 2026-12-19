import { Link } from '@/lib/router-compat'
import { ArrowRight, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buyerProjectStatus, calculateCurrentStep, type BuyerProject } from '@/lib/buyerProjects'
import { BUDGET_LABELS, categoryLabel } from '@/lib/constants'
import { timeAgo } from '@/lib/dateUtils'

export default function BuyerProjectRow({ project, onRemove, openOffers = false }: {
  project: BuyerProject
  openOffers?: boolean
  onRemove?: (project: BuyerProject) => void
}) {
  const { id, title, category, offers } = project
  const meta = [categoryLabel(category), BUDGET_LABELS[project.budget_range || ''], project.city,
    project.created_at && timeAgo(project.created_at)].filter(Boolean)
  const step = calculateCurrentStep(project, offers)
  const statusTone = step === 'choosing' ? 'workspace-badge--lime'
    : step === 'agreement' || step === 'review' ? 'workspace-badge--ok' : ''

  return (
    <li className="workspace-project-item">
      <Link to={'/dashboard/buyer/uppdrag/' + id + (openOffers ? '#offerter' : '')} className="workspace-project-link group">
        <div className="min-w-0">
          <h3 className="workspace-project-title break-words">{title}</h3>
          <p className="workspace-project-meta">{meta.join(' · ')}</p>
        </div>
        <span className={'workspace-badge justify-self-start ' + statusTone}>{buyerProjectStatus(project)}</span>
        <p className="workspace-project-meta">
          <span className="block">{offers.length} {offers.length === 1 ? 'offert' : 'offerter'}</span>
          <span className="block">{project.view_count || 0} {(project.view_count || 0) === 1 ? 'visning' : 'visningar'}</span>
        </p>
        <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
      {onRemove && <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={'Hantera borttagning av ' + title}
        onClick={() => onRemove(project)}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}
    </li>
  )
}
