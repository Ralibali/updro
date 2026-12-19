import { Link } from '@/lib/router-compat'
import { chatLink } from '@/lib/chat'
import { offerClarificationState, type OfferClarificationTopic } from '@/lib/offerClarification'

const labels: Record<OfferClarificationTopic, string> = {
  price: 'Fråga om totalkostnad',
  timeline: 'Fråga om leveranstid',
  scope: 'Fråga vad som ingår',
}

interface OfferQuestionLinkProps {
  projectId: string
  supplierId: string
  agencyName: string
  topic: OfferClarificationTopic
}

export default function OfferQuestionLink({ projectId, supplierId, agencyName, topic }: OfferQuestionLinkProps) {
  if (!projectId || !supplierId) return null
  return (
    <Link
      to={chatLink('buyer', projectId, supplierId)}
      state={offerClarificationState(projectId, supplierId, topic)}
      className="inline-flex min-h-11 max-w-full items-center text-sm font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"
      aria-label={`${labels[topic]} – ${agencyName}`}
    >
      {labels[topic]}
    </Link>
  )
}
