import { beforeEach, describe, expect, it, vi } from 'vitest'
import { decideOfferVersion } from '../offerRevisions'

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
})
