import JsonLd from '@/components/seo/JsonLd'
import { publicArticle } from '@/lib/seoArticleContent'
import { publicContentHref } from '@/lib/publicUrl'
import { canonicalInternalHref, resolveLegacyRedirect } from '@/lib/seoRedirects'
import { setSEOMeta, getOgImage } from '@/lib/seoHelpers'
import ContentToc from '@/components/ContentToc'
import React, { useEffect, useState } from 'react'
import { renderMarkdown } from '@/lib/renderMarkdown'
import { Link, useParams } from '@/lib/router-compat'
import { findArticle, ARTICLES, ARTICLE_TYPE_LABEL, type ArticlePage as ArticleType } from '@/lib/seoArticles'
import { supabase } from '@/integrations/supabase/client'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { ArrowRight, ChevronRight, Calendar } from 'lucide-react'
import SEOLeadCTA from './SEOLeadCTA'
import NotFound from '@/pages/NotFound'
import AuthorBio from '@/components/shared/AuthorBio'
import ShareButtons from '@/components/shared/ShareButtons'
import { Button } from '@/components/ui/button'
import { trackLeadStarted } from '@/lib/analytics'
import { editorialPage, useEditorialContent, type EditorialProps } from './editorialPage'

const ArticleCTA = () => (
  <div className="rounded-xl border border-border bg-foreground text-background p-8 md:p-12 shadow-sm my-10">
    <h2 className="font-display text-2xl md:text-3xl font-bold">
      Redo att ta in offerter? Publicera ditt projekt gratis
    </h2>
    <p className="mt-3 text-background/80 max-w-2xl">
      Beskriv ditt projekt gratis. Updro granskar underlaget innan matchning, du kan få upp till tre offerter och väljer själv vem du vill gå vidare med.
    </p>
    <div className="mt-6 flex flex-wrap gap-3">
      <Link
        to="/publicera"
        onClick={() => trackLeadStarted('seo_article')}
        className="inline-flex items-center gap-2 h-12 px-6 bg-accent text-accent-foreground font-bold font-display uppercase tracking-wide hover:bg-primary/90 transition-colors"
      >
        Publicera uppdrag
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  </div>
)

export interface ArticleRouteData {
  /** Read by the route loader. Without it (client-only render) the page fetches the article itself. */
  article?: ArticleType | undefined
  more?: { slug: string; h1: string; category: string }[] | undefined
}

const ArticlePage = ({ enrichment, article, more }: EditorialProps & ArticleRouteData) => {
  const { slug } = useParams<{ slug: string }>()
  const [loaded, setLoaded] = useState<{ slug: string; page: ArticleType | null } | null>(null)
  const [failedSlug, setFailedSlug] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const fromServer = article?.slug === slug ? article : undefined
  const source = loaded?.slug === slug ? loaded.page : fromServer
  const page = useEditorialContent(source, enrichment)
  const [allArticles, setAllArticles] = useState<ArticleType[]>(ARTICLES)

  useEffect(() => {
    let cancelled = false
    setFailedSlug(null)
    const load = async () => {
      // Try DB first
      try {
        const { data, error } = await supabase
          .from('articles')
          .select('*')
          .eq('slug', slug || '')
          .eq('status', 'published')
          .maybeSingle()
        if (cancelled) return
        if (error) throw error
        if (data) {
          const article = publicArticle(data)
          if (article) {
            setLoaded({ slug: slug || '', page: article })
            return
          }
          throw new Error('Invalid public article response')
        }
      } catch (e) {
        // The server already delivered this article. Keep it when the refresh fails.
        if (cancelled || fromServer) return
        console.warn('articles DB fetch failed, falling back to static', e)
        const fromStatic = findArticle(slug || '')
        if (fromStatic) setLoaded({ slug: slug || '', page: fromStatic })
        // A failed request does not establish that a published CMS page is gone.
        // Preserve the prerendered SEO metadata instead of mounting the noindex 404.
        else setFailedSlug(slug || '')
        return
      }
      // Fallback to static
      const fromStatic = findArticle(slug || '')
      if (!cancelled) setLoaded({ slug: slug || '', page: fromStatic ?? null })
    }
    load()
    return () => { cancelled = true }
  }, [slug, attempt, fromServer])

  // Load related articles list (DB + static merged)
  useEffect(() => {
    if (more?.length) return
    let cancelled = false
    supabase
      .from('articles')
      .select('slug, h1, category, published_date')
      .eq('status', 'published')
      .order('published_date', { ascending: false })
      .then(({ data }) => {
        if (cancelled || !data) return
        const dbArticles: ArticleType[] = data.filter(a => !resolveLegacyRedirect('/artiklar/' + a.slug)).map((a: any) => ({
          slug: a.slug, metaTitle: '', metaDesc: '', h1: a.h1, category: a.category,
          publishedDate: a.published_date, intro: '', sections: [], faq: [], relatedLinks: [],
        }))
        const seen = new Set(dbArticles.map(a => a.slug))
        const merged = [...dbArticles, ...ARTICLES.filter(a => !seen.has(a.slug))]
        setAllArticles(merged)
      })
    return () => { cancelled = true }
  }, [more])

  useEffect(() => {
    if (page) {
      setSEOMeta({ title: page.metaTitle, description: page.metaDesc, canonical: `https://updro.se/artiklar/${page.slug}`, ogType: 'article', ogImage: getOgImage('artiklar') })
    }
  }, [page])

  // Per article, not per refresh: the text may update while the visitor is reading.
  useEffect(() => {
    if (!window.location.hash) window.scrollTo(0, 0)
  }, [slug])

  if (failedSlug === slug) {
    return <><Navbar /><main className="container min-h-[60vh] py-16">
      <h1 className="font-display text-3xl font-bold">Artikeln kunde inte hämtas</h1>
      <p className="mt-4 text-muted-foreground">Ett tillfälligt fel uppstod. Försök igen om en stund.</p>
      <Button className="mt-6" onClick={() => setAttempt(value => value + 1)}>Försök igen</Button>
    </main><Footer /></>
  }

  if (page === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  if (!page) return <NotFound />

  const updatedDate = page.updatedDate || page.publishedDate

  const schemas: any[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: page.h1,
      description: page.metaDesc,
      datePublished: page.publishedDate,
      dateModified: updatedDate,
      author: { '@type': 'Organization', name: 'Updro-redaktionen', url: 'https://updro.se/redaktionell-policy' },
      publisher: {
        '@type': 'Organization',
        name: 'Updro',
        url: 'https://updro.se',
        logo: { '@type': 'ImageObject', url: 'https://updro.se/logo-updro.png' },
      },
      mainEntityOfPage: `https://updro.se/artiklar/${page.slug}`,
      image: getOgImage('artiklar'),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://updro.se/' },
        { '@type': 'ListItem', position: 2, name: 'Artiklar', item: 'https://updro.se/artiklar' },
        { '@type': 'ListItem', position: 3, name: page.h1, item: `https://updro.se/artiklar/${page.slug}` },
      ]
    },
  ]

  if (page.faq.length > 0) {
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: page.faq.map(f => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    })
  }

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      {schemas.map((s, i) => (
        <JsonLd key={i} id={`articlepage-schema-${i}`} data={s} />
      ))}

      <div className="container pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Hem</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/artiklar" className="hover:text-foreground">Artiklar</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{page.h1}</span>
        </nav>
      </div>

      <section className="container py-12 md:py-16">
        <div className="max-w-3xl">
          <div className="flex items-center gap-3 mb-4 flex-wrap">
            <span className="bg-primary/10 text-primary text-xs font-semibold px-3 py-1 rounded-full">{ARTICLE_TYPE_LABEL[page.type || 'guide']}</span>
            <span className="bg-secondary text-secondary-foreground text-xs font-medium px-3 py-1 rounded-full">{page.category}</span>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />
              {new Date(page.publishedDate).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">{page.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{page.intro}</p>
        </div>
      </section>

      <div className="container grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <div id="article-content" className="min-w-0">
      <div className="pb-12">
        <div className="max-w-3xl space-y-10">
          {page.sections.map((section, i) => (
            <React.Fragment key={i}>
              <section>
                <h2 className="font-display text-2xl font-bold mb-4">{section.heading}</h2>
                <div className="prose prose-lg text-muted-foreground max-w-none">
                  {renderMarkdown(section.content)}
                </div>
              </section>
              {i === 0 && <ArticleCTA />}
            </React.Fragment>
          ))}
          <ArticleCTA />
        </div>
        <div className="max-w-3xl mt-10 space-y-5">
          {/* Actual content update date */}
          <div className="bg-muted/40 border rounded-2xl p-5 text-sm text-muted-foreground space-y-1.5">
            <p>
              <span className="text-foreground font-medium">Senast uppdaterad:</span>{' '}
              {new Date(updatedDate).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })}
            </p>
            <p className="text-xs pt-2 border-t border-border/60 mt-2">
              {page.editorialNote || 'Läs artikelns underlag och källor när du jämför uppgifter och väljer nästa steg.'} Hittar du ett fel?{' '}
              <a href="mailto:info@auroramedia.se" className="text-primary underline">
                Mejla oss
              </a>{' '}
              – vi rättar det och uppdaterar datumet.
            </p>
          </div>
          <AuthorBio />
          <div>
            <ShareButtons url={`https://updro.se/artiklar/${page.slug}`} title={page.h1} />
          </div>
        </div>
      </div>

      <SEOLeadCTA categoryName="digitala tjänster" />

      {page.faq.length > 0 && (
        <section className="container py-12">
          <h2 className="font-display text-2xl font-bold mb-6">Vanliga frågor</h2>
          <div className="max-w-3xl space-y-4">
            {page.faq.map((item, i) => (
              <details key={i} className="bg-card border rounded-xl p-5 group">
                <summary className="font-semibold cursor-pointer list-none flex items-center justify-between">
                  {item.q}
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-open:rotate-90 transition-transform" />
                </summary>
                <div className="mt-3 text-muted-foreground leading-relaxed">{renderMarkdown(item.a)}</div>
              </details>
            ))}
          </div>
        </section>
      )}

      {page.relatedLinks.length > 0 && (
        <section className="container py-12 border-t">
          <h2 className="font-display text-xl font-bold mb-4">Relaterade sidor</h2>
          <div className="flex flex-wrap gap-3">
            {page.relatedLinks.map(link => {
              const href = publicContentHref(link.href)
              return href ? <Link key={link.href} to={canonicalInternalHref(href)}
                className="bg-muted rounded-xl px-4 py-2 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors">
                {link.label}
              </Link> : null
            })}
          </div>
        </section>
      )}

      <section className="container py-12 border-t">
        <h2 className="font-display text-xl font-bold mb-4">Fler artiklar</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {(more?.length ? more : allArticles.filter(a => a.slug !== page.slug).slice(0, 6)).map(a => (
            <Link key={a.slug} to={canonicalInternalHref(`/artiklar/${a.slug}`)}
              className="bg-card border rounded-xl p-5 hover:border-primary/30 hover:shadow-md transition-shadow group">
              <span className="text-xs text-primary font-semibold">{a.category}</span>
              <h3 className="font-display font-semibold mt-1 group-hover:text-primary transition-colors line-clamp-2">{a.h1}</h3>
              <span className="text-xs text-muted-foreground mt-2 inline-flex items-center gap-1">
                Läs mer <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      </div><ContentToc target="#article-content" /></div>
      <Footer />
    </div>
  )
}

const EnrichedArticlePage = editorialPage(ArticlePage)
export default EnrichedArticlePage
