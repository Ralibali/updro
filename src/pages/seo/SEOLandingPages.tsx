import { useEffect } from 'react'
import { Link } from '@/lib/router-compat'
import { ArrowRight, Check } from 'lucide-react'
import { AGENCY_FINDER_COPY, agencyFinderPublishUrl, DIGITAL_AGENCY_FINDER, WEB_AGENCY_FINDER, type AgencyFinderPage } from '@/lib/agencyFinder'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { setSEOMeta, setBreadcrumb, setJsonLd } from '@/lib/seoHelpers'

const SEOLandingPage = ({
  title,
  metaDescription,
  canonical,
  h1,
  eyebrow,
  serviceType,
  category,
  wizardDescription,
  intro,
  considerations,
  priceText,
  relatedLinks = [],
}: AgencyFinderPage) => {
  useEffect(() => {
    setSEOMeta({ title, description: metaDescription, canonical })
    setBreadcrumb([
      { name: 'Hem', url: 'https://updro.se/' },
      { name: h1, url: canonical },
    ])
    setJsonLd(`service-${serviceType}`, {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name: serviceType,
      serviceType,
      provider: { '@id': 'https://updro.se/#organization' },
      areaServed: { '@type': 'Country', name: 'Sweden' },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'SEK',
        description: 'Gratis för beställare att skicka in och jämföra offerter.',
      },
    })
  }, [title, metaDescription, canonical, h1, serviceType])

  const publishUrl = agencyFinderPublishUrl({ category, wizardDescription })
  const copy = AGENCY_FINDER_COPY

  return (
    <div className="updro-content-page min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1">
        <article className="container max-w-4xl py-10 md:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">{eyebrow ?? copy.eyebrow}</p>
          <h1 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl md:text-6xl">{h1}</h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground">{intro}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="w-full rounded-xl px-5 py-6 text-base sm:w-auto bg-accent text-accent-foreground hover:bg-accent/90 shadow-brand" asChild><Link to={publishUrl} className="w-full sm:w-auto">
                {copy.primaryCta} <ArrowRight className="ml-2 h-4 w-4" />
              </Link></Button>
            <Button size="lg" variant="outline" className="w-full rounded-xl px-5 py-6 text-base sm:w-auto" asChild><Link to="/#hur-det-fungerar">{copy.howItWorks}</Link></Button>
          </div>

          <div className="mt-8 grid grid-cols-3 gap-2 sm:gap-4">
            {copy.highlights.map(([value, label]) => (
              <div key={label} className="rounded-2xl border bg-card p-3 sm:p-5 shadow-sm">
                <p className="font-display text-sm font-bold sm:text-2xl">{value}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground sm:text-sm">{label}</p>
              </div>
            ))}
          </div>

          <section className="mt-16">
            <h2 className="font-display text-3xl font-bold">{copy.considerationsHeading}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {considerations.map(item => (
                <div key={item} className="flex gap-3 rounded-xl border bg-card p-5">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
                  <p className="text-sm leading-relaxed text-foreground/85">{item}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-14 rounded-2xl border bg-surface-alt p-6 md:p-8">
            <h2 className="font-display text-sm font-bold sm:text-2xl">Vad kostar {serviceType.toLowerCase()}?</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">{priceText}</p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              {copy.priceNote}
            </p>
          </section>

          <section className="mt-14">
            <h2 className="font-display text-3xl font-bold">{copy.stepsHeading}</h2>
            <ol className="mt-6 space-y-4">
              {copy.steps.map((item, index) => (
                <li key={item} className="flex gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">{index + 1}</span>
                  <p className="pt-1 text-foreground/85">{item}</p>
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-14 rounded-xl bg-foreground p-8 text-background md:p-10">
            <h2 className="font-display text-3xl font-bold">{copy.closingHeading}</h2>
            <p className="mt-3 max-w-2xl text-background/75">{copy.closingText}</p>
            <Button size="lg" variant="secondary" className="rounded-xl px-8" asChild><Link to={publishUrl} className="mt-7 inline-block">
                {copy.closingCta} <ArrowRight className="ml-2 h-4 w-4" />
              </Link></Button>
          </div>
          {relatedLinks.length > 0 && (
            <nav className="mt-12 flex flex-wrap gap-3 text-sm">
              {relatedLinks.map(link => (
                <Link key={link.href} to={link.href} className="rounded-full border px-4 py-2 hover:bg-muted">
                  {link.label}
                </Link>
              ))}
            </nav>
          )}
        </article>
      </main>
      <Footer />
    </div>
  )
}

export const HittaWebbbyraPage = () => <SEOLandingPage {...WEB_AGENCY_FINDER} />

export const HittaSeoByraPage = () => (
  <SEOLandingPage
    title="Hitta SEO-byrå – jämför upp till tre offerter | Updro"
    metaDescription="Jämför SEO-byråer inom teknisk SEO, innehåll och lokal synlighet. Beskriv behovet gratis och få upp till tre relevanta offerter."
    canonical="https://updro.se/hitta-seo-byra"
    h1="Hitta en SEO-byrå med rätt metod"
    serviceType="SEO och sökmotoroptimering"
    category="SEO"
    wizardDescription="Vi behöver hjälp av en SEO-byrå med "
    intro="SEO är ett långsiktigt arbete där metod, transparens och uppföljning är minst lika viktigt som pris. Updro hjälper dig jämföra högst tre relevanta upplägg i stället för att skicka förfrågan till ett stort antal byråer."
    considerations={[
      'Vilka affärsmål och sökintentioner arbetet ska bidra till, inte bara lösa rankingpositioner.',
      'Hur teknisk SEO, innehåll, internlänkning och eventuell länkanskaffning ska prioriteras.',
      'Vilka mätetal som rapporteras och hur byrån skiljer verklig affärseffekt från ren trafikökning.',
      'Undvik löften om garanterad förstaplats, otydliga metoder och långa avtal utan mätbara milstolpar.',
    ]}
    priceText="Löpande SEO kan variera från mindre lokala insatser till omfattande nationella program. Kostnaden påverkas av webbplatsens skick, konkurrensen, innehållsbehovet och hur mycket tekniskt arbete som krävs."
  />
)

export const HittaDigitalByraPage = () => <SEOLandingPage {...DIGITAL_AGENCY_FINDER} />
