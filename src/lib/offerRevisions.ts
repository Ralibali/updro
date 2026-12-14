import { z } from 'zod'
import type { PostgrestError } from '@supabase/supabase-js'
import { supabase } from '@/integrations/supabase/client'

// These authored RPCs can roll out after the client. Keep their contract local
// rather than claiming they exist in the generated production schema.
type RevisionRpcArgs = {
  get_offer_revisions: { p_offer_id: string }
  revise_project_offer: {
    p_offer_id: string
    p_expected_revision: number
    p_title: string
    p_description: string
    p_price: number
    p_delivery_weeks: number | null
    p_payment_plan: string | null
  }
  decide_project_offer_version: {
    p_offer_id: string
    p_decision: 'accepted' | 'declined'
    p_expected_revision: number
  }
}
const revisionClient = supabase as unknown as {
  rpc<Name extends keyof RevisionRpcArgs>(
    name: Name,
    args: RevisionRpcArgs[Name],
  ): PromiseLike<{ data: unknown; error: PostgrestError | null }>
}

const revisionSchema = z.object({
  revision: z.number().int().positive(),
  title: z.string(),
  description: z.string(),
  price: z.number(),
  delivery_weeks: z.number().int().nullable(),
  payment_plan: z.string().nullable(),
  created_at: z.string(),
})

export type OfferRevision = z.infer<typeof revisionSchema>

export { formatOfferRevisionPrice } from './offerComparison'

export const isOfferRevisionConflict = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === '40001'

export async function loadOfferRevisions(offerId: string): Promise<OfferRevision[]> {
  const { data, error } = await revisionClient.rpc('get_offer_revisions', { p_offer_id: offerId })
  if (error) throw error
  const parsed = z.array(revisionSchema).safeParse(data)
  if (!parsed.success) throw new Error('Versionshistoriken kunde inte läsas.')
  return parsed.data
}

export type ReviseOfferInput = {
  offerId: string
  expectedRevision: number
  title: string
  description: string
  price: number
  deliveryWeeks: number | null
  paymentPlan: string | null
}

export async function reviseOffer(input: ReviseOfferInput): Promise<number> {
  const { data, error } = await revisionClient.rpc('revise_project_offer', {
    p_offer_id: input.offerId,
    p_expected_revision: input.expectedRevision,
    p_title: input.title,
    p_description: input.description,
    p_price: input.price,
    p_delivery_weeks: input.deliveryWeeks,
    p_payment_plan: input.paymentPlan,
  })
  if (error) throw error
  if (typeof data !== 'number' || !Number.isInteger(data) || (data !== input.expectedRevision && data !== input.expectedRevision + 1)) {
    throw new Error('Versionen kunde inte bekräftas. Kontrollera Mina offerter innan du försöker igen.')
  }
  return data
}

export async function decideOfferVersion(offerId: string, decision: 'accepted' | 'declined', expectedRevision: number): Promise<void> {
  let { data, error } = await revisionClient.rpc('decide_project_offer_version', {
    p_offer_id: offerId, p_decision: decision, p_expected_revision: expectedRevision,
  })
  // A previous database can serve the dashboard while the versioned RPC rolls out.
  // Its original decision endpoint is restricted to version 1 once revisions exist.
  if (error?.code === 'PGRST202' && expectedRevision === 1) {
    const original = await supabase.rpc('decide_project_offer', { p_offer_id: offerId, p_decision: decision })
    data = original.data
    error = original.error
  }
  if (error) throw error
  if (data !== offerId) throw new Error('Beslutet kunde inte bekräftas. Kontrollera offertens status.')
}
