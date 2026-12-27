import { afterEach, expect, it, vi } from 'vitest'

const insert = vi.hoisted(() => vi.fn().mockResolvedValue({ error: null }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ insert }) } }))

import { trackClick } from './usePageTracking'

afterEach(() => vi.restoreAllMocks())

it('counts visitors but not crawlers', async () => {
  const agent = vi.spyOn(window.navigator, 'userAgent', 'get')
  agent.mockReturnValue('Mozilla/5.0 (compatible; Googlebot/2.1)')
  await trackClick('lead_landing_viewed')
  expect(insert).not.toHaveBeenCalled()
  agent.mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) Safari/604.1')
  await trackClick('lead_landing_viewed')
  expect(insert).toHaveBeenCalledTimes(1)
})
