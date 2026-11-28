import type { Tables } from '@/integrations/supabase/types'

export type BuyerProject = Pick<Tables<'projects'>,
  'id' | 'title' | 'category' | 'budget_range' | 'city' | 'status' | 'created_at' | 'view_count'
> & { offers: Pick<Tables<'offers'>, 'status' | 'created_at'>[] }

export function calculateCurrentStep(project: { status?: string | null }, offers: { status: string | null }[]) {
  if (project.status === 'completed') return 'review'
  if (offers.some(offer => offer.status === 'accepted')) return 'agreement'
  if (offers.some(offer => offer.status === 'pending')) return 'choosing'
  if (project.status === 'closed' || project.status === 'rejected') return 'closed'
  if (project.status === 'active') return 'published'
  return 'created'
}

export function buyerProjectStatus(project: BuyerProject) {
  switch (calculateCurrentStep(project, project.offers)) {
    case 'review': return 'Slutfört'
    case 'agreement': return 'Byrå vald'
    case 'choosing': return 'Väntar på ditt beslut'
    case 'published': return 'Öppet för offerter'
    case 'closed': return project.status === 'rejected' ? 'Avvisat' : 'Stängt'
    default: return project.status === 'draft' ? 'Utkast' : 'Väntar på granskning'
  }
}

/** A full project is closed to new offers while its buyer can still choose one. */
export function buyerDecisions(projects: BuyerProject[]) {
  return projects.filter(project => calculateCurrentStep(project, project.offers) === 'choosing')
    .map(project => {
      const pending = project.offers.filter(offer => offer.status === 'pending')
      const dates = pending.map(offer => Date.parse(offer.created_at || '')).filter(Number.isFinite)
      return { project, count: pending.length, oldest: dates.length ? Math.min(...dates) : Infinity }
    })
    .sort((a, b) => a.oldest - b.oldest || a.project.id.localeCompare(b.project.id))
}
