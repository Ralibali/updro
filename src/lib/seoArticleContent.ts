import { categoryLabel } from './constants'
import type { ArticlePage, ArticleType } from './seoArticles'
import { publicContentHref } from './publicUrl'
import { withTimelineAnswer } from './seoTimeline'

const text = (value: unknown) => typeof value === 'string' ? value : ''
const rows = (value: unknown): Record<string, unknown>[] => Array.isArray(value)
  ? value.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object') : []
const date = (value: unknown) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : undefined
const articleTypes = new Set<ArticleType>(['guide', 'news', 'comparison', 'case-study'])

/** Use the same public CMS fields and URL rules before and after JavaScript. */
export function publicArticle(row: Record<string, unknown>): ArticlePage | null {
  const slug = text(row["slug"])
  const h1 = text(row["h1"])
  const publishedDate = date(row["publishedDate"] ?? row["published_date"])
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !h1.trim() || !publishedDate) return null
  const type = row["type"] ?? row["article_type"]
  return withTimelineAnswer({
    slug,
    h1,
    metaTitle: text(row["metaTitle"] ?? row["meta_title"]) || `${h1} | Updro`,
    metaDesc: text(row["metaDesc"] ?? row["meta_desc"]) || text(row["intro"]),
    // The CMS stores a slug ("ehandel"); source articles use the visible name.
    category: categoryLabel(text(row["category"])),
    publishedDate,
    updatedDate: date(row["updatedDate"] ?? row["updated_date"]),
    type: articleTypes.has(type as ArticleType) ? type as ArticleType : 'guide',
    intro: text(row["intro"]),
    sections: rows(row["sections"]).filter(item => typeof item["heading"] === 'string' && typeof item["content"] === 'string')
      .map(item => ({ heading: text(item["heading"]), content: text(item["content"]) })),
    faq: rows(row["faq"]).filter(item => typeof item["q"] === 'string' && typeof item["a"] === 'string')
      .map(item => ({ q: text(item["q"]), a: text(item["a"]) })),
    relatedLinks: rows(row["relatedLinks"] ?? row["related_links"]).flatMap(item => {
      const href = publicContentHref(item["href"])
      return href && typeof item["label"] === 'string' ? [{ label: item["label"], href }] : []
    }),
  })
}
