import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { calculateCurrentStep } from '@/lib/buyerProjects'

const steps = {
  created: { label: 'Uppdrag sparat', description: 'När uppdraget publiceras kan byråerna lämna offert.' },
  published: { label: 'Väntar på offerter', description: 'Uppdraget är publicerat. Byråernas svar visas här.' },
  choosing: { label: 'Välj byrå', description: 'Granska pris, omfattning och tidsplan innan du svarar.' },
  agreement: { label: 'Avtal och uppstart', description: 'Granska samarbetsavtalet med den byrå du har valt.' },
  review: { label: 'Uppdrag slutfört', description: 'Du kan lämna ett omdöme om samarbetet med byrån.' },
  closed: { label: 'Uppdrag stängt', description: 'Uppdraget är stängt för nya offerter.' },
}

interface ProjectStepperProps {
  project: { status?: string | null }
  offers: { status: string | null }[]
  onScrollToOffers: () => void
  onOpenAgreement: () => void
  onOpenReview?: (() => void) | undefined
}

export default function ProjectStepper({ project, offers, onScrollToOffers, onOpenAgreement, onOpenReview }: ProjectStepperProps) {
  const current = calculateCurrentStep(project, offers)
  const step = steps[current]
  const pendingCount = offers.filter(offer => offer.status === 'pending').length
  const action = current === 'choosing' ? { label: pendingCount === 1 ? 'Läs offerten' : 'Jämför offerter', open: onScrollToOffers }
    : current === 'agreement' ? { label: 'Granska avtalet', open: onOpenAgreement }
    : current === 'review' && onOpenReview ? { label: 'Till omdömet', open: onOpenReview } : null

  return (
    <section aria-label="Uppdragets status" className={'workspace-card mb-6 flex flex-wrap items-center justify-between gap-5 ' + (action ? 'workspace-card--lime' : '')}>
      <div className="min-w-0">
        <h2 className="text-xl">{step.label}</h2>
        {(current !== 'review' || onOpenReview) && <p className="mt-1 text-sm">{step.description}</p>}
      </div>
      {action && <Button type="button" className="workspace-pill workspace-pill--dark" onClick={action.open}>
        {action.label}<ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Button>}
    </section>
  )
}
