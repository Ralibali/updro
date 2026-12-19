// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchPublicProfiles } from '../../build/publicContent'
import edge from '../../edge/canonical-redirects'

afterEach(() => vi.restoreAllMocks())

describe('directory build and HTTP delivery', () => {
  it('reads subsequent public RPC pages and refuses to silently publish a failed fetch', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch')
    const row = { slug: 'byra', company_name: 'Byrå', city: 'Solna', categories: ['Google Ads'], bio: null }
    const page = Array.from({ length: 100 }, (_, i) => ({ ...row, slug: 'byra-' + i }))
    fetcher.mockResolvedValueOnce(Response.json(page)).mockResolvedValueOnce(Response.json([{ ...row, slug: 'sista' }]))
    expect(await fetchPublicProfiles('https://example.test', 'anon')).toHaveLength(101)
    expect(new URL(String(fetcher.mock.calls[1]![0])).searchParams.get('offset')).toBe('100')
    fetcher.mockResolvedValue(new Response(null, { status: 503 }))
    await expect(fetchPublicProfiles('https://example.test', 'anon')).rejects.toThrow('503')
  })
  it.each([
    ['http://updro.se/', 'https://updro.se/'],
    ['https://updro.se/artiklar/?utm_source=x', 'https://updro.se/artiklar?utm_source=x'],
    ['http://updro.se/webbyra-stockholm/?q=1', 'https://updro.se/byraer/stockholm/webbutveckling?q=1'],
  ])('returns a one-hop HTTP redirect from %s', async (from, to) => {
    const response = await edge.fetch(new Request(from))
    expect(response.status).toBe(301)
    expect(response.headers.get('location')).toBe(to)
  })
})
