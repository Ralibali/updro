import JsonLd from '@/components/seo/JsonLd'
import { useEffect, useState } from 'react'
import { Link, useParams } from '@/lib/router-compat'
import { getCategoryBySlug, SEO_CITIES } from '@/lib/seoAgencyData'
import { setSEOMeta } from '@/lib/seoHelpers'
import { useAgencyDirectory } from '@/hooks/useAgencyDirectory'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import InlineBriefForm from '@/components/shared/InlineBriefForm'
import { uxBuyerQuestion, categoryAdvice, categoryAgencyLabel, categoryMeta } from '@/lib/agencyCategoryCopy'
import { supabase } from '@/integrations/supabase/client'
import { shouldIndexCityService } from '@/lib/seoCityIndexing'
import { isUpdroOperatorAgency, UPDRO_OPERATOR_DISCLOSURE } from '@/lib/agencyPublicTrust'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import NotFound from '@/pages/NotFound'
import { ChevronRight, MapPin, Star, Clock3, FileText, TrendingUp } from 'lucide-react'
import {
  findCategoryStats,
  formatResponseTime,
  isValidCategoryStats,
  shouldShowCategoryStats,
  type CategoryStats,
} from '@/lib/categoryMarketStats'

const AgencyCategoryPage = () => {
  const { kategori } = useParams<{ kategori: string }>()
  const category = getCategoryBySlug(kategori || '')
  const { shown: agencies, loading, error, retry } = useAgencyDirectory({ category: category?.dbCategory })
  const [marketStats, setMarketStats] = useState<CategoryStats | null>(null)

  useEffect(() => {
    if (category) {
      setSEOMeta({
        title: `${categoryAgencyLabel(category.slug, category.name)} i Sverige | Updro`,
        description: categoryMeta(category.slug, category.name),
        canonical: `https://updro.se/byraer/kategori/${category.slug}`,
      })
    }
    window.scrollTo(0, 0)
  }, [category])

  useEffect(() => {
    if (!category) return
    supabase.functions
      .invoke('category-stats')
      .then(({ data }) => {
        if (isValidCategoryStats(data)) {
          setMarketStats(findCategoryStats(data.categories, category.name))
        }
      })
      .catch(() => {
        /* Funktionen är inte deployerad ännu – statistikraden hålls dold. */
      })
  }, [category])



  if (!category) return <NotFound />

  const schemas = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Hem', item: 'https://updro.se/' },
      { '@type': 'ListItem', position: 2, name: 'Byråer', item: 'https://updro.se/byraer' },
      { '@type': 'ListItem', position: 3, name: category.name, item: `https://updro.se/byraer/kategori/${category.slug}` },
    ]},
  ]

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      {schemas.map((s, i) => <JsonLd key={i} id={`agencycategorypage-schema-${i}`} data={s} />)}

      <div className="container pt-6">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/" className="hover:text-foreground">Hem</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/byraer" className="hover:text-foreground">Byråer</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{category.name}</span>
        </nav>
      </div>

      <section className="container py-12">
        <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">{categoryAgencyLabel(category.slug, category.name)} i Sverige</h1>
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl">{category.description}</p>
        {shouldShowCategoryStats(marketStats) && marketStats && (
          <div className="mt-6 flex flex-wrap gap-2.5" aria-label="Marknadstal för kategorin">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium">
              <FileText className="h-4 w-4 text-accent" aria-hidden="true" />
              {marketStats.projects} publicerade uppdrag
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium">
              <TrendingUp className="h-4 w-4 text-accent" aria-hidden="true" />
              {marketStats.avg_offers_per_project} offerter per uppdrag i snitt
            </span>
            {formatResponseTime(marketStats.median_hours_to_first_offer) && (
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3.5 py-1.5 text-sm font-medium">
                <Clock3 className="h-4 w-4 text-accent" aria-hidden="true" />
                Första offerten {formatResponseTime(marketStats.median_hours_to_first_offer)}
              </span>
            )}
          </div>
        )}
      </section>

      <section className="container pb-10" aria-labelledby="category-brief-title">
        <div className="grid gap-6 rounded-2xl border bg-muted/40 p-5 sm:p-8 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 id="category-brief-title" className="font-display text-2xl font-semibold">Så får du jämförbara offerter</h2>
            <p className="mt-3 max-w-prose text-muted-foreground">{categoryAdvice(category.slug)}</p>
          </div>
          <InlineBriefForm key={category.slug} category={category.dbCategory} source="seo_category" submitLabel="Fortsätt med projektet" />
        </div>
      </section>

      <section className="container pb-16">
        <h2 className="font-display text-xl font-semibold mb-6">Byråprofiler inom {category.name.toLowerCase()} i Sverige</h2>
        {error && <DirectoryStatus loading={false} error retry={retry} />}
        {!agencies.length && (loading || error) ? loading && <DirectoryStatus loading error={false} retry={retry} /> : agencies.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Just nu visas inga publicerade byråprofiler i denna kategori. Beskriv ditt behov för att ge relevanta byråer möjlighet att svara.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agencies.map(a => (
              <Link key={a.id} to={`/byra/${a.slug}`} className="bg-card rounded-xl border p-5 hover:shadow-md transition-shadow">
                <h3 className="font-display font-semibold">{a.profiles?.company_name || a.profiles?.full_name || 'Byrå'}</h3>
                {isUpdroOperatorAgency(a) && <p className="mt-1 text-sm text-muted-foreground">{UPDRO_OPERATOR_DISCLOSURE}</p>}
                <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                  {a.profiles?.city && <><MapPin className="h-3 w-3" /> {a.profiles.city}</>}
                  {(a.avg_rating || 0) > 0 && <><Star className="h-3 w-3 ml-2 text-amber-500" /> {a.avg_rating}</>}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Top 5 cities for this category */}
      <section className="container pb-8">
        <h2 className="font-display text-lg font-semibold mb-4">{category.name} per stad</h2>
        <div className="flex flex-wrap gap-2">
          {SEO_CITIES.filter(c => shouldIndexCityService(c.slug, category.slug)).slice(0, 10).map(c => (
            <Link key={c.slug} to={`/byraer/${c.slug}/${category.slug}`}
              className="text-sm px-3 py-1.5 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors">
              {category.name} i {c.name}
            </Link>
          ))}
        </div>
      </section>

      {category.slug === 'ux-ui-design' && <section className="container max-w-3xl pb-12">
        <h2 className="font-display text-2xl font-bold">{uxBuyerQuestion.heading}</h2>
        <p className="mt-3">{uxBuyerQuestion.content}</p>
      </section>}
      <Footer />
    </div>
  )
}

export default AgencyCategoryPage
