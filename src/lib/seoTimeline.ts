import type { ArticlePage } from './seoArticles'

export const timelineSlug = 'hur-lang-tid-tar-seo'

/** Apply the same lead to the CMS article in the prerender and the browser. */
export function withTimelineAnswer(article: ArticlePage): ArticlePage {
  if (article.slug !== timelineSlug) return article
  const heading = 'Hur lång tid tar SEO?'
  const first = article.sections.find(section => section.heading === heading)
  return {
    ...article,
    intro: 'Räkna med ungefär 4–12 månader för att se tydliga resultat av SEO. Följ utvecklingen från indexerade sidor till klick och förfrågningar.',
    sections: [
      first ?? { heading, content: 'De första förändringarna kan synas efter några veckor. För affärsresultat är 4–12 månader en rimlig planeringshorisont. Konkurrensen, webbplatsens utgångsläge och när åtgärderna genomförs påverkar tidslinjen.' },
      ...article.sections.filter(section => section.heading !== heading),
    ],
  }
}
