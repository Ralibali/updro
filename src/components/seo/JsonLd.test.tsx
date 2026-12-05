import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import JsonLd from './JsonLd'

afterEach(() => {
  cleanup()
  document.head.querySelectorAll('script[type="application/ld+json"]').forEach(node => node.remove())
})

describe('structured data after prerendering', () => {
  it('replaces the matching entity, retains the organization and cleans up on unmount', () => {
    const initial = document.createElement('script')
    initial.id = 'updro-static-schema'
    initial.type = 'application/ld+json'
    initial.textContent = JSON.stringify({ '@graph': [
      { '@type': 'Organization', name: 'Updro' },
      { '@type': 'Article', headline: 'Old article' },
      { '@type': 'BreadcrumbList', itemListElement: [] },
    ] })
    document.head.append(initial)
    const { unmount } = render(<JsonLd id="current-article" data={{ '@type': 'Article', headline: 'Published article' }} />)
    const nodes = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(script => {
      const schema = JSON.parse(script.textContent || '{}')
      return schema['@graph'] || [schema]
    })
    expect(nodes.filter(node => node['@type'] === 'Article')).toEqual([{ '@type': 'Article', headline: 'Published article' }])
    expect(nodes.some(node => node['@type'] === 'Organization')).toBe(true)
    unmount()
    expect(document.getElementById('current-article')).toBeNull()
  })

  it('keeps script-breaking CMS text inside JSON and tolerates a malformed old graph', () => {
    const broken = document.createElement('script')
    broken.id = 'updro-static-schema'
    broken.type = 'application/ld+json'
    broken.textContent = '{broken'
    document.head.append(broken)
    const headline = '</script><img src=x onerror=alert(1)>'
    render(<JsonLd id="safe-article" data={{ '@type': 'Article', headline }} />)
    const script = document.getElementById('safe-article')!
    expect(JSON.parse(script.textContent!).headline).toBe(headline)
    expect(script.outerHTML).not.toContain('<img')
    expect(broken.isConnected).toBe(false)
  })
})
