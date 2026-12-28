import { useEffect } from 'react'
import { Link, useParams } from '@/lib/router-compat'
import { getCategoryBySlug, getCityBySlug } from '@/lib/seoAgencyData'
import { setSEOMeta, setJsonLd, setBreadcrumb } from '@/lib/seoHelpers'
import { useLocalAgencies } from '@/hooks/useLocalAgencies'
import { localAgencies } from '@/lib/localAgencies'
import { localDirectorySchema } from '@/lib/localDirectorySchema'
import { agencyTerm, cityServiceGuide } from '@/lib/cityServiceGuide'
import { shouldIndexCityService } from '@/lib/seoCityIndexing'
import { SERVICE_CATEGORIES } from '@/lib/seoCities'
import { seoLeadPath } from '@/lib/seoLeadPath'
import { renderMarkdown } from '@/lib/renderMarkdown'
import LocalAgencyList from '@/components/shared/LocalAgencyList'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import NotFound from '@/pages/NotFound'
import SEOLeadCTA from '@/components/seo/SEOLeadCTA'
import { Button } from '@/components/ui/button'

export default function AgencyCityCategoryPage() {
  const { stad = '', kategori = '' } = useParams()
  const city = getCityBySlug(stad)
  const service = getCategoryBySlug(kategori)
  const { listings, error, retry } = useLocalAgencies(stad, kategori)

  useEffect(() => {
    if (!city || !service) return
    const page = cityServiceGuide(city, service, localAgencies(city.slug, service.slug))
    const url = 'https://updro.se/byraer/' + city.slug + '/' + service.slug
    setSEOMeta({ title: page.title, description: page.description, canonical: url, noindex: !shouldIndexCityService(city.slug, service.slug), follow: true })
    setBreadcrumb([{ name: 'Hem', url: 'https://updro.se/' }, { name: 'Byråer', url: 'https://updro.se/byraer' },
      { name: city.name, url: 'https://updro.se/byraer/' + city.slug }, { name: service.name, url }])
    setJsonLd('city-cat-faq-jsonld', {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: page.faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    })
    window.scrollTo(0, 0)
  }, [city, service])

  useEffect(() => {
    if (!city || !service) return
    const page = cityServiceGuide(city, service, listings)
    setJsonLd('city-cat-directory-jsonld', localDirectorySchema({
      url: `https://updro.se/byraer/${city.slug}/${service.slug}`,
      name: page.h1,
      description: page.description,
      agencies: listings,
    }))
  }, [city, service, listings])

  if (!city || !service) return <NotFound />
  const page = cityServiceGuide(city, service, listings)
  const otherServices = SERVICE_CATEGORIES.filter(item => item.slug !== kategori && shouldIndexCityService(stad, item.slug))
  return <div className="updro-content-page min-h-screen flex flex-col">
    <Navbar />
    <main>
      <nav className="container flex flex-wrap gap-2 pt-6 text-sm text-muted-foreground" aria-label="Brödsmulor">
        <Link to="/">Hem</Link><span aria-hidden="true">/</span><Link to="/byraer">Byråer</Link><span aria-hidden="true">/</span>
        <Link to={'/byraer/' + stad}>{city.name}</Link><span aria-hidden="true">/</span><span aria-current="page">{service.name}</span>
      </nav>
      <header className="container py-8 md:py-12">
        <h1 className="font-display max-w-3xl text-3xl font-bold tracking-tight md:text-5xl">{page.h1}</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{page.intro}</p>
        <Button asChild className="mt-5"><Link to={seoLeadPath(kategori, city.name)}>Jämför offerter gratis</Link></Button>
      </header>
      <LocalAgencyList agencies={listings} heading={page.directoryHeading} updated={page.updated} />
      {error && <div className="container pb-6"><DirectoryStatus loading={false} error retry={retry} /></div>}
      <div className="container">
        {page.sections.map(section => <section key={section.heading} className="max-w-3xl pb-8">
          <h2 className="font-display text-2xl font-bold mb-3">{section.heading}</h2>
          <div className="leading-relaxed text-muted-foreground">{renderMarkdown(section.content)}</div>
        </section>)}
        <section className="max-w-3xl pb-10">
          <h2 className="font-display text-2xl font-bold mb-4">Vanliga frågor</h2>
          {page.faq.map(item => <details key={item.q} className="border-b py-4">
            <summary className="font-semibold cursor-pointer">{item.q}</summary><p className="mt-2 text-muted-foreground">{item.a}</p>
          </details>)}
        </section>
        <nav aria-label="Samma tjänst i närliggande städer" className="pb-8">
          <h2 className="font-display text-xl font-bold mb-3">Samma tjänst i närliggande städer</h2>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">{page.nearbyLinks.map(link => <li key={link.href}><Link className="underline" to={link.href}>{link.label}</Link></li>)}</ul>
        </nav>
        <nav aria-label={'Fler byråer i ' + city.name} className="pb-8 flex flex-wrap gap-4">
          <Link className="underline" to={'/byraer/' + stad}>Alla digitalbyråer i {city.name}</Link>
          {otherServices.map(item => <Link key={item.slug} className="underline" to={'/byraer/' + stad + '/' + item.slug}>{agencyTerm(item)} i {city.name}</Link>)}
        </nav>
      </div>
      <SEOLeadCTA category={kategori} categoryName={service.name + ' i ' + city.name} />
    </main>
    <Footer />
  </div>
}
