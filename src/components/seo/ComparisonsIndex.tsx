import { useEffect } from 'react'
import { Link } from '@/lib/router-compat'
import { COMPARISON_PAGES } from '@/lib/seoComparisons'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { ArrowRight, ChevronRight } from 'lucide-react'
import SEOLeadCTA from './SEOLeadCTA'
import { setSEOMeta } from '@/lib/seoHelpers'

const ComparisonsIndex = () => {
  useEffect(() => {
    setSEOMeta({
      title: 'Jämför byråer och alternativ | Updro',
      description: 'Välj byrå för webb, e-handel, SEO eller design. Använd köpguiderna för att jämföra arbetsprover, offerter och ansvar.',
      canonical: 'https://updro.se/jamfor',
    })
    window.scrollTo(0, 0)
  }, [])

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />

      <div className="container pt-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Hem</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">Jämför</span>
        </nav>
      </div>

      <section className="container py-12 md:py-16">
        <div className="max-w-3xl">
          <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">Så jämför du byråer och offerter</h1>
          <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
            Välj den tjänst du behöver. I köpguiderna hittar du frågor att ställa till byrån och underlag att be om innan du skriver avtal.
          </p>
        </div>
      </section>

      <section className="container pb-12">
        <div className="grid sm:grid-cols-2 gap-6">
          {COMPARISON_PAGES.map(page => (
            <Link key={page.slug} to={`/${page.slug}`}
              className="bg-card border rounded-xl p-6 hover:border-primary/30 hover:shadow-md transition-all group">
              <h2 className="font-display text-lg font-bold group-hover:text-primary transition-colors">{page.h1}</h2>
              <p className="text-sm text-muted-foreground mt-2 line-clamp-2">{page.metaDesc}</p>
              <span className="text-sm text-primary mt-3 inline-flex items-center gap-1">
                Läs jämförelsen <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <SEOLeadCTA categoryName="digitala tjänster" />
      <Footer />
    </div>
  )
}

export default ComparisonsIndex
