import type { Database } from '@/integrations/supabase/types'
import { supabase } from '@/integrations/supabase/client'
import { z } from 'zod'

export type UnlockResult = {
  already_unlocked: boolean
  credits_left: number
  reserved_until?: string
}

export const unlockProject = async (projectId: string): Promise<UnlockResult> => {
  const { data, error } = await supabase.rpc('unlock_project_for_supplier', {
    p_project_id: projectId,
  })

  if (error) throw error
  const parsed = z.object({
    already_unlocked: z.boolean(),
    credits_left: z.number().int().nonnegative(),
    reserved_until: z.string().nullish(),
  }).safeParse(data)
  if (!parsed.success) throw new Error('Upplåsningen kunde inte bekräftas. Ladda om sidan innan du försöker igen.')
  const result: UnlockResult = {
    already_unlocked: parsed.data.already_unlocked,
    credits_left: parsed.data.credits_left,
    ...(parsed.data.reserved_until ? { reserved_until: parsed.data.reserved_until } : {}),
  }
  if (!result.already_unlocked) {
    try {
      const { trackClick } = await import('@/hooks/usePageTracking')
      trackClick('project_unlocked', 'Låst upp uppdrag', { project_id: projectId })
    } catch { /* analytics best effort */ }
  }
  return result
}

export type SubmitOfferInput = {
  projectId: string
  title: string
  description: string
  price: number
  deliveryWeeks: number | null
  paymentPlan: string
  attachmentUrl: string | null
}

interface SubmitOfferArgs {
  p_project_id: string
  p_title: string
  p_description: string
  p_price: number
  p_delivery_weeks: number | null
  p_payment_plan: string
  p_attachment_url: string | null
}
type GeneratedSubmitOfferArgs = Database['public']['Functions']['submit_project_offer']['Args']

export const submitProjectOffer = async (input: SubmitOfferInput): Promise<string> => {
  // The request has always carried explicit nulls for an empty delivery time or attachment.
  // The generated argument type only allows leaving them out, so the contract is typed here.
  const args: SubmitOfferArgs = {
    p_project_id: input.projectId,
    p_title: input.title,
    p_description: input.description,
    p_price: input.price,
    p_delivery_weeks: input.deliveryWeeks,
    p_payment_plan: input.paymentPlan,
    p_attachment_url: input.attachmentUrl,
  }
  const { data, error } = await supabase.rpc('submit_project_offer', args as unknown as GeneratedSubmitOfferArgs)

  if (error) throw error
  if (typeof data !== 'string' || !data) throw new Error('Offerten kunde inte bekräftas. Kontrollera Mina offerter innan du försöker igen.')
  try {
    const { trackClick } = await import('@/hooks/usePageTracking')
    trackClick('offer_submitted', 'Skickade offert', { project_id: input.projectId })
  } catch { /* analytics best effort */ }
  return data
}

export type SlotSummary = {
  maxOffers: number
  offerCount: number
  slotsTaken: number
  /** When the current agency's reserved slot expires, if it holds one and has not answered yet. */
  myReservedUntil: string | null
}

/**
 * Offer slots per project: an unlock reserves a slot for seven days when a
 * credit was used, three days on the monthly plan. Returns
 * null when the summary is unavailable (for example before the migration is
 * deployed) so callers can fall back to offer counts.
 */
export async function getProjectSlotSummaries(projectIds: string[]): Promise<Map<string, SlotSummary> | null> {
  const ids = [...new Set(projectIds)]
  const summaries = new Map<string, SlotSummary>()
  try {
    // The SQL function accepts at most 200 IDs per call.
    for (let start = 0; start < ids.length; start += 200) {
      const { data, error } = await supabase.rpc('get_project_slot_summary', { p_project_ids: ids.slice(start, start + 200) })
      if (error || !Array.isArray(data)) return null
      for (const row of data) summaries.set(row.project_id, {
        maxOffers: row.max_offers, offerCount: row.offer_count, slotsTaken: row.slots_taken,
        myReservedUntil: row.my_reserved_until || null,
      })
    }
    return summaries
  } catch {
    return null
  }
}

/** Free slots for a new agency. Falls back to offers when no slot summary exists. */
export function openSlots(project: { max_offers?: number | null; offer_count?: number | null }, summary?: SlotSummary | null, fallbackMax = 3) {
  const max = summary?.maxOffers ?? project.max_offers ?? fallbackMax
  const taken = summary ? summary.slotsTaken : project.offer_count || 0
  return Math.max(0, max - taken)
}

export function hasReservedSlot(summary?: SlotSummary | null): summary is SlotSummary & { myReservedUntil: string } {
  return !!summary?.myReservedUntil && Date.parse(summary.myReservedUntil) > Date.now()
}

export function canReceiveOffer(project: { status: string | null; max_offers: number | null; offer_count: number | null }, summary?: SlotSummary | null) {
  return project.status === 'active' && (summary?.offerCount ?? project.offer_count ?? 0) < (summary?.maxOffers ?? project.max_offers ?? 3)
    && (hasReservedSlot(summary) || openSlots(project, summary) > 0)
}

export async function decideProjectOffer(offerId: string, decision: 'accepted' | 'declined') {
  const { data, error } = await supabase.rpc('decide_project_offer', { p_offer_id: offerId, p_decision: decision })
  if (error) throw error
  if (data !== offerId) throw new Error('Beslutet kunde inte bekräftas. Ladda om sidan och kontrollera offertens status.')
}

export async function closeProjectWithoutOffer(projectId: string) {
  const { data, error } = await supabase.rpc('close_project_without_offer', { p_project_id: projectId })
  if (error) throw error
  if (data !== projectId) throw new Error('Uppdragets status kunde inte bekräftas. Ladda om sidan.')
}

const contactSchema = z.object({
  full_name: z.string().nullable(), company_name: z.string().nullable(),
  email: z.string().nullable(), phone: z.string().nullable(), city: z.string().nullable().optional(),
})
export type ProjectContact = z.infer<typeof contactSchema>

export async function getUnlockedProjectContact(projectId: string): Promise<ProjectContact | null> {
  const { data, error } = await supabase.rpc('get_unlocked_project_contact', { p_project_id: projectId })
  if (error) throw error
  if (data === null) return null
  const parsed = contactSchema.safeParse(data)
  if (!parsed.success) throw new Error('Kontaktuppgifterna kunde inte läsas.')
  return parsed.data
}

export const OFFER_ATTACHMENT_BUCKET = 'offer-attachments'
export const OFFER_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024

export const OFFER_ATTACHMENT_MIME_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
}

export const OFFER_ATTACHMENT_ALLOWED_EXTENSIONS = Object.keys(OFFER_ATTACHMENT_MIME_TYPES)

export const OFFER_ATTACHMENT_ACCEPT = OFFER_ATTACHMENT_ALLOWED_EXTENSIONS.map(ext => `.${ext}`).join(',')

export type AttachmentValidation =
  | { ok: true; extension: string; contentType: string }
  | { ok: false; error: string }

export const validateOfferAttachment = (file: File): AttachmentValidation => {
  if (file.size > OFFER_ATTACHMENT_MAX_BYTES) {
    return { ok: false, error: 'Filen är för stor. Max 10 MB tillåts.' }
  }
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  const mapped = OFFER_ATTACHMENT_MIME_TYPES[extension]
  if (!mapped) {
    return { ok: false, error: 'Filtypen stöds inte. Använd PDF, DOC, DOCX, JPG eller PNG.' }
  }
  return { ok: true, extension, contentType: mapped }
}

const safeBaseName = (name: string) =>
  name
    .replace(/\.[^.]+$/, '')
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'bilaga'

const randomToken = () => {
  const cryptoApi: Crypto | undefined =
    typeof globalThis !== 'undefined' ? (globalThis.crypto as Crypto | undefined) : undefined
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID().replace(/-/g, '').slice(0, 16)
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
}

export const buildOfferAttachmentPath = (
  supplierId: string,
  projectId: string,
  file: File,
  extension: string,
) => {
  const base = safeBaseName(file.name)
  return `${supplierId}/${projectId}/${Date.now()}-${randomToken()}-${base}.${extension}`
}

export const uploadOfferAttachment = async (
  supplierId: string,
  projectId: string,
  file: File,
): Promise<string> => {
  const validation = validateOfferAttachment(file)
  if (validation.ok !== true) {
    throw new Error(validation.error)
  }
  const path = buildOfferAttachmentPath(supplierId, projectId, file, validation.extension)
  const { error } = await supabase.storage
    .from(OFFER_ATTACHMENT_BUCKET)
    .upload(path, file, { contentType: validation.contentType, upsert: false })
  if (error) throw error
  return path
}

export const getOfferAttachmentSignedUrl = async (
  path: string,
  expiresInSeconds = 60 * 10,
): Promise<string> => {
  const { data, error } = await supabase.storage
    .from(OFFER_ATTACHMENT_BUCKET)
    .createSignedUrl(path, expiresInSeconds)
  if (error) throw error
  if (!data?.signedUrl) throw new Error('Kunde inte skapa signerad länk.')
  return data.signedUrl
}

export type LeadRefundReason =
  | 'invalid_contact'
  | 'no_response'
  | 'fake_lead'
  | 'duplicate'
  | 'wrong_scope'
  | 'other'

export const requestLeadRefund = async (
  projectId: string,
  reason: LeadRefundReason,
  details: string,
): Promise<string> => {
  const { data, error } = await (supabase as any).rpc('request_lead_refund', {
    p_project_id: projectId,
    p_reason: reason,
    p_details: details.trim() || null,
  })

  if (error) throw error
  return data as string
}

export type LeadRefundReviewResult = {
  status: 'approved' | 'rejected'
  credit_refunded: boolean
}

export const reviewLeadRefundRequest = async (
  requestId: string,
  decision: 'approved' | 'rejected',
  adminNote: string,
): Promise<LeadRefundReviewResult> => {
  const { data, error } = await (supabase as any).rpc('review_lead_refund_request', {
    p_request_id: requestId,
    p_decision: decision,
    p_admin_note: adminNote.trim() || null,
  })

  if (error) throw error
  return data as LeadRefundReviewResult
}
