import { priceGuideHref } from '@/lib/priceGuideData'
import { categoryLabel } from '@/lib/constants'
import { useEffect, useState } from 'react'
import { useParams, Link } from '@/lib/router-compat'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { supabase } from '@/integrations/supabase/client'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { MapPin, Globe, ArrowRight, ArrowLeft, ExternalLink } from 'lucide-react'
import RatingDisplay from '@/components/shared/RatingDisplay'
import { CATEGORY_PRICE_MAP } from '@/lib/categoryPriceMap'
import { setSEOMeta, setJsonLd } from '@/lib/seoHelpers'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import { seoLeadPath } from '@/lib/seoLeadPath'
import NotFound from '@/pages/NotFound'
import { publicWebUrl } from '@/lib/publicUrl'
import { shouldIndexPublicAgency } from '@/lib/seoAgencyProfile'
import { isExcludedPublicAgency, isUpdroOperatorAgency, UPDRO_OPERATOR_DISCLOSURE, type PublicAgency } from '@/lib/agencyPublicTrust'
import './agencyPresentation.css'

/** `initial` comes from the route loader, so the first HTML response has the profile. */
const AgencyProfilePage = ({ initial }: { initial?: PublicAgency | undefined }) => {
  const { slug } = useParams()
  const fromServer = initial?.slug === slug ? initial : undefined
  const [agency, setAgency] = useState<any>(fromServer ?? null)
  const [profile, setProfile] = useState<any>(fromServer ?? null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [loading, setLoading] = useState(!fromServer)

  useEffect(() => {
    if (!slug || isExcludedPublicAgency({ slug })) {
      setAgency(null)
      setProfile(null)
      setError(false)
      setLoading(false)
      return
    }
    if (fromServer) {
      setAgency(fromServer)
      setProfile(fromServer)
      setError(false)
      setLoading(false)
      return
    }
    let cancelled = false
    const fetchAgency = async () => {
      setLoading(true)
      setError(false)
      setAgency(null)
      setProfile(null)
      try {
        const { data, error: queryError } = await supabase.rpc('get_public_agencies').eq('slug', slug).maybeSingle()
        if (cancelled) return
        if (queryError) throw queryError
        const publicAgency = data && !isExcludedPublicAgency(data) ? data : null
        setAgency(publicAgency)
        setProfile(publicAgency)
      } catch {
        if (!cancelled) setError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchAgency()
    return () => { cancelled = true }
  }, [slug, attempt, fromServer])

  useEffect(() => {
    if (agency && profile && !isExcludedPublicAgency({ slug }) && !isExcludedPublicAgency(agency)) {
      const name = profile.company_name || profile.full_name || 'Byrå'
      const url = `https://updro.se/byra/${slug}`
      setSEOMeta({
        title: `${name} – Byråprofil | Updro`,
        description: `Se ${name}s profil på Updro. Tjänster och presentation. Beskriv ditt projekt och jämför offerter.`,
        canonical: url,
        ogType: 'profile',
        noindex: !shouldIndexPublicAgency(agency),
        follow: true,
      })

      const schema: any = {
        '@context': 'https://schema.org',
        '@type': 'ProfessionalService',
        '@id': url,
        name,
        url,
        description: agency.bio || `${name} – byrå på Updro.`,
        areaServed: profile.city || 'Sverige',
        address: profile.city
          ? { '@type': 'PostalAddress', addressLocality: profile.city, addressCountry: 'SE' }
          : undefined,
        image: publicWebUrl(agency.logo_url) || undefined,
        sameAs: publicWebUrl(agency.website_url) ? [publicWebUrl(agency.website_url)] : undefined,
      }
      if (agency.review_count > 0 && agency.avg_rating > 0) {
        schema.aggregateRating = {
          '@type': 'AggregateRating',
          ratingValue: Number(agency.avg_rating).toFixed(1),
          reviewCount: agency.review_count,
          bestRating: 5,
          worstRating: 1,
        }
      }
      const schemaElement = setJsonLd('agency-jsonld', schema)
      return () => schemaElement?.remove()
    }
    return undefined
  }, [agency, profile, slug])

  if (isExcludedPublicAgency({ slug })) return <NotFound />

  if (loading) return (
    <div className="updro-content-page agency-presentation min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 flex items-center justify-center py-16"><p role="status" className="text-sm text-muted-foreground">Hämtar byråprofilen…</p></main>
      <Footer />
    </div>
  )

  if (error) return <div className="updro-content-page agency-presentation min-h-screen flex flex-col"><Navbar /><main className="container flex-1 py-12"><DirectoryStatus loading={false} error retry={() => setAttempt(value => value + 1)} /></main><Footer /></div>
  if (!agency) return <NotFound />

  const services = [...new Set<string>([...(agency.categories || []).map(categoryLabel), ...(agency.services || [])])]
  const name = profile?.company_name || profile?.full_name || 'Byrå'
  const websiteUrl = publicWebUrl(agency.website_url)
  const portfolioUrls = (Array.isArray(agency.portfolio_urls) ? agency.portfolio_urls : [])
    .map(publicWebUrl).filter((url: string | null): url is string => url !== null)

  return (
    <div className="updro-content-page agency-presentation min-h-screen flex flex-col">
      <Navbar />
      <main className="container agency-page flex-1">
        <Link to="/byraer" className="agency-back"><ArrowLeft aria-hidden="true" className="h-4 w-4" />Alla byråprofiler</Link>
        {agency.cover_url && <img className="agency-profile-cover" src={agency.cover_url} alt="" decoding="async" />}
        <header className="agency-profile-header">
          <div className="agency-logo">
            {agency.logo_url ? <img src={agency.logo_url} alt={`${name} logotyp`} decoding="async" /> : <span aria-hidden="true">{name[0]}</span>}
          </div>
          <div className="agency-profile-name">
            <h1 className="workspace-title">{name}</h1>
            <div className="agency-profile-meta">
              <span className="workspace-badge workspace-badge--lime">Byråprofil på Updro</span>
              <span className="agency-location"><MapPin aria-hidden="true" className="h-3.5 w-3.5" />{profile?.city || 'Sverige'}</span>
              <RatingDisplay avgRating={agency.avg_rating || 0} reviewCount={agency.review_count || 0} />
            </div>
            {isUpdroOperatorAgency(agency) && <p className="mt-3 text-sm text-muted-foreground">{UPDRO_OPERATOR_DISCLOSURE}</p>}
          </div>
        </header>

        <div className="agency-profile-layout">
          <Tabs defaultValue="overview" className="agency-profile-content">
            <TabsList className="agency-profile-tabs">
              <TabsTrigger value="overview">Översikt</TabsTrigger>
              <TabsTrigger value="reviews">Omdömen ({agency.review_count || 0})</TabsTrigger>
            </TabsList>
            <TabsContent value="overview" className="agency-profile-sections">
              {(agency.bio || services.length > 0 || agency.completed_projects > 0) && <section className="workspace-card workspace-card--white">
                {agency.bio && <>
                  <h2 className="workspace-subheading">Om byrån</h2>
                  <p className="agency-profile-copy">{agency.bio}</p>
                </>}
                {services.length > 0 && <div className={agency.bio ? 'mt-7' : ''}>
                  <h2 className="workspace-subheading">Tjänster</h2>
                  <ul className="agency-service-tags">{services.map(service => <li key={service} className="workspace-badge">{service}</li>)}</ul>
                </div>}
                {agency.completed_projects > 0 && <p className="agency-profile-stat"><strong>{agency.completed_projects}</strong><span>genomförda uppdrag via Updro</span></p>}
              </section>}
              {portfolioUrls.length > 0 && <section className="workspace-card workspace-card--white">
                <h2 className="workspace-subheading">Arbetsprover</h2>
                <ul className="agency-portfolio-list">{portfolioUrls.map((url: string) => <li key={url}>
                  <a href={url} target="_blank" rel="ugc noopener noreferrer"><span>{url.replace(/^https?:\/\//, '')}</span><ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" /></a>
                </li>)}</ul>
              </section>}
            </TabsContent>
            <TabsContent value="reviews" className="agency-profile-sections">
              <section className="workspace-card workspace-card--white">
                <h2 className="workspace-subheading">Omdömen från uppdrag via Updro</h2>
                <p className="agency-profile-copy">{agency.review_count > 0 ? `${agency.review_count} omdömen med snittbetyg ${Number(agency.avg_rating).toFixed(1)} av 5.` : 'Det finns ännu inga omdömen kopplade till slutförda uppdrag för den här byrån.'}</p>
                <p className="mt-4 text-sm text-muted-foreground">Här räknas bara omdömen från beställare med ett slutfört projekt och en accepterad offert från byrån. Be även om referenser och arbetsprover som passar ditt behov.</p>
              </section>
            </TabsContent>
          </Tabs>

          <aside className="agency-profile-aside">
            <section className="workspace-card workspace-card--dark agency-project-prompt">
              <h2 className="workspace-subheading">Hitta rätt för ditt projekt.</h2>
              <p>Beskriv vad du behöver hjälp med och jämför upp till tre offerter från relevanta byråer.</p>
              <Link to={seoLeadPath(agency.categories?.[0])}>Beskriv ditt projekt <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
              <small>Gratis för beställare · Ingen köpplikt</small>
            </section>
            <section className="workspace-card">
              <h2 className="workspace-subheading">Byråuppgifter</h2>
              <dl className="agency-company-info">
                <div><dt>Ort</dt><dd>{profile?.city || 'Sverige'}</dd></div>
                {agency.created_at && <div><dt>På Updro sedan</dt><dd>{new Date(agency.created_at).getFullYear()}</dd></div>}
                <div><dt>Profilstatus</dt><dd>Publicerad på Updro</dd></div>
              </dl>
              {websiteUrl && <a className="agency-website" href={websiteUrl} target="_blank" rel="ugc noopener noreferrer"><span className="inline-flex items-center gap-2"><Globe aria-hidden="true" className="h-4 w-4" />Besök byråns hemsida</span><ExternalLink aria-hidden="true" className="h-4 w-4" /></a>}
            </section>
            {(agency.categories || []).some((category: string) => CATEGORY_PRICE_MAP[category]) && <section className="workspace-card workspace-card--white">
              <h2 className="workspace-subheading">Vad kostar det?</h2>
              <p className="text-sm text-muted-foreground mb-4">Se marknadspriser innan du beskriver ditt projekt.</p>
              <ul className="space-y-3">{(agency.categories || []).filter((category: string) => CATEGORY_PRICE_MAP[category]).slice(0, 3).map((category: string) => <li key={category}>
                <Link to={priceGuideHref(CATEGORY_PRICE_MAP[category]!.guideSlug)} className="inline-flex items-center gap-2 text-sm underline underline-offset-4">{CATEGORY_PRICE_MAP[category]!.guideLabel}<ArrowRight aria-hidden="true" className="h-3.5 w-3.5" /></Link>
              </li>)}</ul>
            </section>}
          </aside>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default AgencyProfilePage
