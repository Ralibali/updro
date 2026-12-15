import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decideOfferVersion, loadOfferRevisions, reviseOffer } from '../offerRevisions'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc } }))

describe('decisions during a database rollout', () => {
  beforeEach(() => rpc.mockReset())

  it('can decide an original offer when the database still serves the original API', async () => {
    rpc.mockResolvedValueOnce({ error: { code: 'PGRST202' } }).mockResolvedValueOnce({ data: 'offer' })
    await decideOfferVersion('offer', 'declined', 1)
    expect(rpc).toHaveBeenLastCalledWith('decide_project_offer', { p_offer_id: 'offer', p_decision: 'declined' })
  })

  it.each([[2, 'PGRST202'], [1, '40001'], [1, '42501']])('keeps the version check for version %i and error %s', async (version: number, code: string) => {
    rpc.mockResolvedValueOnce({ error: { code } })
    await expect(decideOfferVersion('offer', 'accepted', version)).rejects.toEqual({ code })
    expect(rpc).toHaveBeenCalledTimes(1)
  })

  it('reports missing history RPCs instead of inventing an empty history', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'PGRST202' } })
    await expect(loadOfferRevisions('offer')).rejects.toEqual({ code: 'PGRST202' })
    expect(rpc).toHaveBeenCalledWith('get_offer_revisions', { p_offer_id: 'offer' })
  })

  it('validates history received through the rollout contract', async () => {
    rpc.mockResolvedValueOnce({ data: [{ revision: 0 }], error: null })
    await expect(loadOfferRevisions('offer')).rejects.toThrow('Versionshistoriken kunde inte läsas.')
  })

  it.each(['2', null, 4])('rejects an unconfirmed revision response %s', async data => {
    rpc.mockResolvedValueOnce({ data, error: null })
    await expect(reviseOffer({ offerId: 'offer', expectedRevision: 1, title: 'Offert', description: 'Beskrivning', price: 100, deliveryWeeks: null, paymentPlan: null })).rejects.toThrow('Versionen kunde inte bekräftas.')
  })

  it('confirms the next revision without changing the RPC arguments', async () => {
    rpc.mockResolvedValueOnce({ data: 2, error: null })
    await expect(reviseOffer({ offerId: 'offer', expectedRevision: 1, title: 'Offert', description: 'Beskrivning', price: 100, deliveryWeeks: null, paymentPlan: null })).resolves.toBe(2)
    expect(rpc).toHaveBeenCalledWith('revise_project_offer', {
      p_offer_id: 'offer', p_expected_revision: 1, p_title: 'Offert', p_description: 'Beskrivning',
      p_price: 100, p_delivery_weeks: null, p_payment_plan: null,
    })
  })
})
