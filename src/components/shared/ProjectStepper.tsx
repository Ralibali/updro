import { ArrowRight, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { calculateCurrentStep } from '@/lib/buyerProjects'

const steps = [
  { id: 'created', label: 'Uppdrag sparat', description: 'När uppdraget publiceras kan byråerna lämna offert.' },
  { id: 'published', label: 'Väntar på offerter', description: 'Uppdraget är publicerat. Byråernas svar visas här.' },
  { id: 'choosing', label: 'Välj byrå', description: 'Granska pris, omfattning och tidsplan innan du svarar.' },
  { id: 'agreement', label: 'Avtal och uppstart', description: 'Granska samarbetsavtalet med den byrå du har valt.' },
  { id: 'review', label: 'Uppdrag slutfört', description: 'Du kan lämna ett omdöme om samarbetet med byrån.' },
] as const

interface ProjectStepperProps {
  project: { status?: string | null }
  offers: { status: string | null }[]
  onScrollToOffers: () => void
  onOpenAgreement: () => void
  onOpenReview?: () => void
}

export default function ProjectStepper({ project, offers, onScrollToOffers, onOpenAgreement, onOpenReview }: ProjectStepperProps) {
  const current = calculateCurrentStep(project, offers)
  const currentIndex = steps.findIndex(step => step.id === current)
  const pendingCount = offers.filter(offer => offer.status === 'pending').length
  const action = current === 'choosing' ? { label: pendingCount === 1 ? 'Läs offerten' : 'Jämför offerter', open: onScrollToOffers }
    : current === 'agreement' ? { label: 'Granska avtalet', open: onOpenAgreement }
    : current === 'review' && onOpenReview ? { label: 'Till omdömet', open: onOpenReview } : null

  return (
    <section aria-label="Uppdragets status" className="rounded-xl border bg-card p-4 sm:p-5">
      <h2 className="mb-4 font-display font-semibold">Uppdragets status</h2>
      {current === 'closed' ? <p className="text-sm text-muted-foreground">Uppdraget är stängt för nya offerter.</p> :
        <ol className="space-y-0 md:space-y-4">
          {steps.map((step, index) => {
            const isCurrent = current === step.id
            return (
              <li key={step.id} aria-current={isCurrent ? 'step' : undefined} className={isCurrent ? 'flex gap-3' : 'hidden gap-3 md:flex'}>
                <span aria-hidden="true" className={'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ' +
                  (isCurrent ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>
                  {index < currentIndex ? <Check size={14} /> : index + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p className={isCurrent ? 'text-sm font-semibold' : 'text-sm text-muted-foreground'}>{step.label}</p>
                  {isCurrent && (
                    <>
                      {(step.id !== 'review' || onOpenReview) && <p className="mt-1 text-sm text-muted-foreground">{step.description}</p>}
                      {action && <Button type="button" size="sm" className="mt-3" onClick={action.open}>
                        {action.label}<ArrowRight className="ml-1 h-4 w-4" aria-hidden="true" />
                      </Button>}
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ol>}
    </section>
  )
}
