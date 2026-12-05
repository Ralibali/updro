import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { buyerProjectStatus, type BuyerProject } from '@/lib/buyerProjects'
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
  return (
    <li className="flex items-start gap-2 rounded-xl border bg-card p-4">
      <Link to={'/dashboard/buyer/uppdrag/' + id + (openOffers ? '#offerter' : '')} className="min-w-0 flex-1 rounded hover:text-primary">
        <span className="text-xs font-semibold text-primary">{buyerProjectStatus(project)}</span>
        <h3 className="mt-1 break-words font-semibold">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{meta.join(' · ')}</p>
        <p className="mt-2 text-xs text-muted-foreground">
          {offers.length} {offers.length === 1 ? 'offert' : 'offerter'} · {project.view_count || 0} {(project.view_count || 0) === 1 ? 'visning' : 'visningar'}
        </p>
      </Link>
      {onRemove && <Button type="button" variant="ghost" size="icon" aria-label={'Hantera borttagning av ' + title}
        onClick={() => onRemove(project)}><Trash2 className="h-4 w-4" aria-hidden="true" /></Button>}
    </li>
  )
}
