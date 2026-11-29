import { useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, MapPin, Search } from 'lucide-react'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import RatingDisplay from '@/components/shared/RatingDisplay'
import VerificationChecklist from '@/components/shared/VerificationChecklist'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAgencyDirectory, type DirectoryAgency } from '@/hooks/useAgencyDirectory'
import { CATEGORY_DEFINITIONS, categoryLabel, resolveCategory } from '@/lib/constants'
import { setSEOMeta } from '@/lib/seoHelpers'
import { seoLeadPath } from '@/lib/seoLeadPath'

const searchable = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('sv-SE')

function AgencyCard({ agency, directorySearch }: { agency: DirectoryAgency; directorySearch: string }) {
  const profile = agency.profiles
  const name = profile?.company_name || profile?.full_name || 'Byråprofil'
  const logo = agency.logo_url || profile?.avatar_url
  const specialties = [...new Set((agency.categories || []).map(categoryLabel).concat(agency.services || []))].slice(0, 3)

  return (
    <Link to={`/byra/${agency.slug}`} state={{ directorySearch }} aria-label={`Visa profil för ${name}`} className="updro-directory-card group">
      <div className="flex items-center gap-3">
        <Avatar aria-hidden="true" className="h-12 w-12 rounded-xl border border-border/70">
          {logo && <AvatarImage src={logo} alt="" className="bg-white object-contain" />}
          <AvatarFallback className="rounded-none bg-secondary text-base font-semibold text-primary">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <h3 className="break-words font-display text-lg font-semibold leading-tight group-hover:text-primary">{name}</h3>
          {profile?.city && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{profile.city}</p>}
        </div>
      </div>
      {specialties.length > 0 && <p className="mt-4 text-sm font-medium text-foreground">{specialties.join(' · ')}</p>}
      {agency.bio && <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{agency.bio}</p>}
      <VerificationChecklist
        isVerified={agency.is_verified ?? false}
        hasFskatt={agency.has_fskatt ?? false}
        creditCheckPassed={agency.credit_check_passed ?? false}
        completedProjects={agency.completed_projects ?? 0}
      />
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        {agency.review_count ? <RatingDisplay avgRating={agency.avg_rating || 0} reviewCount={agency.review_count} /> : <span className="text-xs text-muted-foreground">Inga omdömen ännu</span>}
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary">Visa profil <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
      </div>
    </Link>
  )
}

const BrowseAgenciesPage = () => {
  const { agencies, loading, error, retry } = useAgencyDirectory()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const category = resolveCategory(params.get('kategori'))
  const selectedService = CATEGORY_DEFINITIONS.find(item => item.value === category)
  const words = searchable(query).trim().split(/\s+/).filter(Boolean)
  const hasFilters = Boolean(words.length || category)

  useEffect(() => {
    setSEOMeta({
      title: 'Hitta byråer i Sverige – Jämför och välj rätt byrå | Updro',
      description: 'Hitta digitala byråer efter tjänst och stad. Granska profiler och verifieringsuppgifter, eller beskriv projektet gratis för att jämföra högst tre offerter.',
      canonical: 'https://updro.se/byraer',
    })
  }, [])

  function updateFilters(changes: { q?: string; kategori?: string }) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, preventScrollReset: true })
  }

  const filtered = agencies.filter(agency => {
    const services = [...(agency.categories || []), ...(agency.services || [])]
    if (category && !services.some(value => resolveCategory(value) === category)) return false
    if (!words.length) return true
    const profile = agency.profiles
    const fields = [profile?.company_name, profile?.full_name, profile?.city, ...services, ...services.map(categoryLabel)]
    const haystack = searchable(fields.join(' '))
    return words.every(word => haystack.includes(word))
  })

  return (
    <div className="updro-content-page flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1 bg-surface-alt">
        <section aria-labelledby="directory-title" className="bg-[#13314a] text-white dark:bg-[#112638]">
          <div className="container py-7 sm:py-10 lg:py-12">
            <h1 id="directory-title" className="font-display text-4xl leading-tight md:text-5xl">Hitta rätt digital byrå</h1>
            <p className="mt-2 text-base leading-relaxed text-slate-200">Jämför byråer efter kompetens och ort.</p>
            <div role="search" aria-label="Sök i byråkatalogen" className="mt-5 grid max-w-4xl gap-3 sm:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] sm:gap-4">
              <div>
                <label htmlFor="agency-search" className="mb-1.5 block text-sm font-semibold">Sök byrå</label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                  <Input id="agency-search" type="search" placeholder="Byrånamn, stad eller tjänst" value={query}
                    onChange={event => updateFilters({ q: event.target.value })} className="h-12 rounded-xl pl-11 text-foreground md:text-base" />
                </div>
              </div>
              <div>
                <label htmlFor="agency-service" className="mb-1.5 block text-sm font-semibold">Tjänst</label>
                <select id="agency-service" value={selectedService?.slug || ''} onChange={event => updateFilters({ kategori: event.target.value })}
                  className="updro-select h-12 w-full rounded-xl border border-input bg-card pl-3.5 pr-10 text-base text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                  <option value="">Alla tjänster</option>
                  {CATEGORY_DEFINITIONS.map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}
                </select>
              </div>
            </div>
          </div>
        </section>
        <section aria-labelledby="directory-results" className="container pb-14 pt-5 sm:pt-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <div className="flex flex-wrap items-center gap-x-3">
              <div role="status" aria-atomic="true">
                <h2 id="directory-results" className="font-display text-xl sm:text-2xl">
                  {loading || error ? 'Byråer' : `${filtered.length} ${filtered.length === 1 ? 'byrå' : 'byråer'}`}
                </h2>
              </div>
              {hasFilters && filtered.length > 0 && <button type="button" className="min-h-11 text-sm font-medium text-primary underline underline-offset-4" onClick={() => updateFilters({ q: '', kategori: '' })}>Rensa filter</button>}
            </div>
            <Link to={seoLeadPath(category || undefined)} className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Jämför offerter gratis <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          {loading || error ? <DirectoryStatus loading={loading} error={error} retry={retry} /> : filtered.length ? (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map(agency => <li key={agency.id} className="min-w-0"><AgencyCard agency={agency} directorySearch={params.toString()} /></li>)}
            </ul>
          ) : (
            <div className="rounded-xl border bg-card p-6 sm:p-8">
              <h3 className="font-display text-lg font-semibold">{hasFilters ? 'Ingen byrå matchar din sökning' : 'Det finns inga byråprofiler att visa just nu'}</h3>
              {hasFilters && <>
                <p className="mt-2 text-sm text-muted-foreground">Prova en annan stad eller tjänst, eller ta bort filtren för att se alla byråer.</p>
                <Button variant="outline" className="mt-4 min-h-11" onClick={() => updateFilters({ q: '', kategori: '' })}>Visa alla byråer</Button>
              </>}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  )
}

export default BrowseAgenciesPage
