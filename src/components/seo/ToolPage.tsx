import { setSEOMeta } from '@/lib/seoHelpers'
import { useEffect } from 'react'
import { Link, useParams } from '@/lib/router-compat'
import { findTool } from '@/lib/seoTools'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { renderMarkdown } from '@/lib/renderMarkdown'
import { ChevronRight, Calculator } from 'lucide-react'
import SEOLeadCTA from './SEOLeadCTA'
import NotFound from '@/pages/NotFound'
import WebsitePriceCalculator from './WebsitePriceCalculator'
import QuoteComparison from './QuoteComparison'
import BriefGenerator from './BriefGenerator'

const toolComponents = {
  'hemsida-pris-kalkylator': WebsitePriceCalculator,
  'jamfor-byraofferter': QuoteComparison,
  'kravspecifikation-mall': BriefGenerator,
}

const ToolPage = () => {
  const { slug } = useParams<{ slug: string }>()
  const page = findTool(slug || '')

  useEffect(() => {
    if (page) {
      setSEOMeta({ title: page.metaTitle, description: page.metaDesc, canonical: `https://updro.se/verktyg/${page.slug}` })
    }
    window.scrollTo(0, 0)
  }, [page])

  if (!page) return <NotFound />
  const Tool = toolComponents[page.slug]

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />

      <div className="container pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Hem</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/verktyg" className="hover:text-foreground">Verktyg</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{page.h1}</span>
        </nav>
      </div>

      <section className="container py-12 md:py-16">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-primary mb-3">
            <Calculator className="h-5 w-5" />
            <span className="text-sm font-semibold uppercase tracking-wider">Gratis verktyg</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">{page.h1}</h1>
          <p className="mt-4 text-lg text-muted-foreground leading-relaxed">{page.intro}</p>
        </div>
      </section>

      <section className="container pb-12">
        <Tool />
      </section>

      {page.sections && (
        <div className="container space-y-10 pb-12">
          {page.sections.map(section => (
            <section key={section.heading} className="max-w-3xl">
              <h2 className="mb-4 font-display text-2xl font-bold">{section.heading}</h2>
              <div className="text-muted-foreground">{renderMarkdown(section.content)}</div>
            </section>
          ))}
        </div>
      )}

      <SEOLeadCTA categoryName="digitala tjänster" />

      <section className="container py-12 border-t">
        <h2 className="font-display text-xl font-bold mb-4">Relaterade sidor</h2>
        <div className="flex flex-wrap gap-3">
          {page.relatedLinks.map(link => (
            <Link key={link.href} to={link.href}
              className="bg-muted rounded-xl px-4 py-2 text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors">
              {link.label}
            </Link>
          ))}
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default ToolPage
