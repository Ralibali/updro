import LocalAgencyList from '@/components/shared/LocalAgencyList'
import { useLocalAgencies } from '@/hooks/useLocalAgencies'
import { localAgencies } from '@/lib/localAgencies'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCityBySlug } from '@/lib/seoAgencyData'
import { CITIES, SERVICE_CATEGORIES, getNearbyCities } from '@/lib/seoCities'
import { getCityDeep } from '@/lib/seoCityContent'
import { setSEOMeta, setJsonLd, setBreadcrumb } from '@/lib/seoHelpers'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import { shouldIndexCityService } from '@/lib/seoCityIndexing'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import NotFound from '@/pages/NotFound'
import SEOLeadCTA from '@/components/seo/SEOLeadCTA'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowRight, ChevronRight, MapPin, Search, Calendar, Check } from 'lucide-react'

const LAST_UPDATED = '2026-09-06'

const AgencyCityPage = () => {
  const { stad } = useParams<{ stad: string }>()
  const city = getCityBySlug(stad || '')
  const cityData = CITIES.find(c => c.slug === stad)
  const deep = getCityDeep(stad || '')
  const { listings, error, retry } = useLocalAgencies(stad || '')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!city) return
    const url = `https://updro.se/byraer/${city.slug}`
    setSEOMeta({
      title: city.slug === 'jonkoping' ? 'Digitalbyrå i Jönköping – jämför byråer och offerter | Updro' : `Digitala byråer i ${city.name} – jämför offerter | Updro`,
      description: `Hitta digitala byråer i ${city.name}. Webbutveckling, SEO, e-handel, Google Ads, design – jämför offerter kostnadsfritt. Högst tre byråer kan lämna offert.`,
      canonical: url,
    })
    setBreadcrumb([
      { name: 'Hem', url: 'https://updro.se/' },
      { name: 'Byråer', url: 'https://updro.se/byraer' },
      { name: city.name, url },
    ])
    setJsonLd('city-page-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: `Digitala byråer i ${city.name}`,
      description: `Jämför offerter från digitala byråer i ${city.name}.`,
      isPartOf: { '@id': 'https://updro.se/#website' },
      about: { '@type': 'City', name: city.name },
      datePublished: '2026-01-01',
      dateModified: LAST_UPDATED,
      inLanguage: 'sv-SE',
    })
    if (deep?.faq?.length) {
      setJsonLd('city-faq-jsonld', {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: deep.faq.map(f => ({
          '@type': 'Question',
          name: f.q,
          acceptedAnswer: { '@type': 'Answer', text: f.a },
        })),
      })
    }
    window.scrollTo(0, 0)
  }, [city, deep])



  if (!city) return <NotFound />

  const filtered = listings.filter(agency => agency.name.toLocaleLowerCase('sv').includes(search.trim().toLocaleLowerCase('sv')))

  const nearby = getNearbyCities(city.slug, 8)
  const nearbyWithAgencies = nearby.filter(c => localAgencies(c.slug).length > 0)

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />

      <div className="container pt-6">
        <nav className="flex items-center gap-1.5 text-sm text-muted-foreground" aria-label="Brödsmulor">
          <Link to="/" className="hover:text-foreground">Hem</Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/byraer" className="hover:text-foreground">Byråer</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-foreground font-medium">{city.name}</span>
        </nav>
      </div>

      <section className="container py-10 md:py-16">
        <div className="max-w-3xl">
          <div className="flex items-center gap-2 text-primary mb-3">
            <MapPin className="h-4 w-4" />
            <span className="text-xs font-semibold uppercase tracking-wider">
              {city.name}{cityData?.region ? ` · ${cityData.region}` : ''}{cityData?.population ? ` · ${cityData.population} inv.` : ''}
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-bold tracking-tight">
            Digitala byråer i {city.name}
          </h1>


          {city.slug === 'jonkoping' && (
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground leading-relaxed">
              Letar du efter en digitalbyrå i Jönköping? Jämför byråernas inriktning inom webb, e-handel och marknadsföring. Beskriv ditt projekt, din budget och önskad leveranstid för att kunna jämföra relevanta offerter på samma villkor.
            </p>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <Button size="lg" className="rounded-xl shadow-blue" asChild><Link to="/publicera">
                Publicera uppdrag i {city.name} <ArrowRight className="ml-2 h-4 w-4" />
              </Link></Button>
          </div>

          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5"><Calendar className="h-3 w-3" /> Senast uppdaterad: {LAST_UPDATED}</span>
            <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-accent" /> Gratis offertjämförelse</span>
            <span className="flex items-center gap-1.5"><Check className="h-3 w-3 text-accent" /> Upp till 3 offerter</span>
          </div>
        </div>
      </section>

      <section className="container pb-8">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input aria-label={`Sök byrånamn i ${city.name}`} placeholder={`Sök byrå i ${city.name}...`} value={search} onChange={e => setSearch(e.target.value)} className="pl-10 rounded-xl" />
        </div>
      </section>

      {search && !filtered.length
        ? <p className="container pb-8" role="status">Ingen byrå matchar din sökning.</p>
        : <LocalAgencyList agencies={filtered} heading={'Byråer i ' + city.name} />}
      {error && <div className="container pb-6"><DirectoryStatus loading={false} error retry={retry} /></div>}
      <section className="container pb-10 max-w-3xl">          <p className="mt-5 text-lg text-muted-foreground leading-relaxed">
            {deep?.intro || `${cityData?.techDescription || city.description} Via Updro jämför du offerter från kvalitetssäkrade byråer i ${city.name} – kostnadsfritt och utan förpliktelser.`}
          </p>
      </section>
      {/* Service category links – primary 10 with rich names */}
      <section className="container pb-12">
        <h2 className="font-display text-2xl font-bold mb-6">Tjänster i {city.name}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SERVICE_CATEGORIES.filter(cat => shouldIndexCityService(city.slug, cat.slug)).map(cat => (
            <Link key={cat.slug} to={`/byraer/${city.slug}/${cat.slug}`}
              className="group bg-card border rounded-xl p-4 hover:border-primary/30 hover:shadow-md transition-all">
              <h3 className="font-display font-semibold group-hover:text-primary transition-colors">
                {city.slug === 'orebro' && cat.slug === 'digital-marknadsforing' ? 'Digital byrå i Örebro' : cat.name + ' i ' + city.name}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {cat.shortName.charAt(0).toUpperCase() + cat.shortName.slice(1)} i {city.name} – jämför offerter
              </p>
              <span className="text-xs text-primary mt-2 inline-flex items-center gap-1">
                Se byråer <ArrowRight className="h-3 w-3" />
              </span>
            </Link>
          ))}
        </div>
      </section>



      {/* Djupinnehåll om stadens byråmarknad */}
      {deep && (
        <section className="container pb-16">
          <div className="max-w-3xl space-y-10">
            {deep.sections.map(s => (
              <article key={s.heading}>
                <h2 className="font-display text-2xl font-bold mb-4">{s.heading}</h2>
                <div className="space-y-4 text-muted-foreground leading-relaxed">
                  {s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
                </div>
              </article>
            ))}
            <p className="text-xs text-muted-foreground border-t pt-4">
              Pris- och marknadsuppgifter på denna sida är uppskattningar baserade på vanligt förekommande nivåer i branschen och kan avvika från enskilda offerter.
            </p>
          </div>
        </section>
      )}

      {/* FAQ */}
      {deep?.faq?.length ? (
        <section className="container pb-16">
          <div className="max-w-3xl">
            <h2 className="font-display text-2xl font-bold mb-6">Vanliga frågor om byråer i {city.name}</h2>
            <div className="space-y-4">
              {deep.faq.map(f => (
                <div key={f.q} className="bg-card border rounded-xl p-5">
                  <h3 className="font-display font-semibold mb-2">{f.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <SEOLeadCTA categoryName={`digitala tjänster i ${city.name}`} />

      {/* Other cities */}
      <section className="container py-12 border-t">
        <h2 className="font-display text-xl font-semibold mb-4">Byråer i andra städer</h2>
        <div className="flex flex-wrap gap-2">
          {nearby.map(c => (
            <Link key={c.slug} to={`/byraer/${c.slug}`}
              className="text-sm px-3 py-1.5 rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors">
              Byråer i {c.name}
            </Link>
          ))}
          <Link to="/stader" className="text-sm px-3 py-1.5 rounded-lg text-primary hover:underline">
            Se alla städer →
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}

export default AgencyCityPage
