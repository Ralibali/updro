import { describe, expect, it } from 'vitest'
import { publicArticle } from './seoArticleContent'
import { publicContentHref, publicWebUrl } from './publicUrl'

describe('public content URL boundary', () => {
  it.each(['javascript:alert(1)', 'JaVaScRiPt:alert(1)', 'data:text/html,test', '//evil.example', '/\\evil.example', 'https://name:password@example.se', 'https://good.example\n.evil.example'])('rejects executable or ambiguous profile URL %s', href => {
    expect(publicWebUrl(href)).toBeNull()
    expect(publicContentHref(href)).toBeNull()
  })
  it('keeps real websites, portfolio paths and local article links', () => {
    expect(publicWebUrl(' https://example.se/case?view=1#resultat ')).toBe('https://example.se/case?view=1#resultat')
    expect(publicWebUrl('http://example.se')).toBe('http://example.se/')
    expect(publicContentHref('/seo/pris?utm_source=guide')).toBe('/seo/pris?utm_source=guide')
  })
})

describe('public CMS articles', () => {
  it('uses the real updated date and rejects malformed blocks and unsafe related links', () => {
    const article = publicArticle({
      slug: 'publicerad-guide', h1: 'Publicerad guide', published_date: '2026-01-15', updated_date: '2026-11-18',
      meta_title: 'Guide | Updro', meta_desc: 'Guidebeskrivning',
      sections: [null, { heading: 'Underlag', content: '<img src=x onerror=alert(1)>' }, { heading: 123, content: [] }],
      faq: [{ q: 'Fråga?', a: 'Svar.' }, { q: {}, a: 'Inte giltig' }],
      related_links: [{ label: 'Källa', href: 'https://example.se/' }, { label: 'Byråer', href: '/byraer' }, { label: 'Attack', href: 'javascript:alert(1)' }],
    })!
    expect(article.updatedDate).toBe('2026-11-18')
    expect(article.sections).toEqual([{ heading: 'Underlag', content: '<img src=x onerror=alert(1)>' }])
    expect(article.faq).toEqual([{ q: 'Fråga?', a: 'Svar.' }])
    expect(article.relatedLinks).toHaveLength(2)
    expect(publicArticle({ slug: '../admin', h1: 'Bad', published_date: '2026-01-01' })).toBeNull()
    expect(publicArticle({ slug: 'bad-date', h1: 'Bad', published_date: 'not-a-date' })).toBeNull()
  })
})
