import { useEffect, useState } from 'react'
import { Link } from '@/lib/router-compat'
import Navbar from '@/components/Navbar'
import Footer from '@/components/Footer'
import { useAgencyDirectory } from '@/hooks/useAgencyDirectory'
import DirectoryStatus from '@/components/shared/DirectoryStatus'
import { seoLeadPath } from '@/lib/seoLeadPath'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CATEGORIES, categoryLabel } from '@/lib/constants'
import { ArrowRight, Search, MapPin } from 'lucide-react'
import RatingDisplay from '@/components/shared/RatingDisplay'
import { setSEOMeta } from '@/lib/seoHelpers'
import { isUpdroOperatorAgency, UPDRO_OPERATOR_DISCLOSURE } from '@/lib/agencyPublicTrust'
import { categoryAgencyLabel } from '@/lib/agencyCategoryCopy'
import { CITIES, SERVICE_CATEGORIES } from '@/lib/seoCities'
import { shouldIndexCityService } from '@/lib/seoCityIndexing'
import './agencyPresentation.css'

const quickCategories = ['Webbutveckling', 'E-handel', 'SEO']

const linkList = 'mt-3 flex flex-wrap gap-x-5 gap-y-1'
const linkStyle = 'inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-primary md:min-h-0'

/** Ways into the directory for a buyer who starts from a service or a city. */
const DirectoryLinks = () => {
  const local = CITIES.flatMap(city => SERVICE_CATEGORIES.filter(service => shouldIndexCityService(city.slug, service.slug))
    .map(service => ({ href: `/byraer/${city.slug}/${service.slug}`, label: `${categoryAgencyLabel(service.slug, service.name)} i ${city.name}` })))
  return (
    <div className="mt-12 space-y-8 border-t pt-8">
      <nav aria-labelledby="directory-services">
        <h2 id="directory-services" className="workspace-subheading">Byråer per tjänst</h2>
        <ul className={linkList}>{SERVICE_CATEGORIES.map(service => <li key={service.slug}>
          <Link className={linkStyle} to={`/byraer/kategori/${service.slug}`}>{categoryAgencyLabel(service.slug, service.name)}</Link>
        </li>)}</ul>
      </nav>
      <nav aria-labelledby="directory-cities">
        <h2 id="directory-cities" className="workspace-subheading">Byråer per stad</h2>
        <ul className={linkList}>{CITIES.map(city => <li key={city.slug}>
          <Link className={linkStyle} to={`/byraer/${city.slug}`}>{city.name}</Link>
        </li>)}</ul>
      </nav>
      {local.length > 0 && <nav aria-labelledby="directory-local">
        <h2 id="directory-local" className="workspace-subheading">Tjänst och stad</h2>
        <ul className={linkList}>{local.map(link => <li key={link.href}>
          <Link className={linkStyle} to={link.href}>{link.label}</Link>
        </li>)}</ul>
      </nav>}
    </div>
  )
}

const BrowseAgenciesPage = () => {
  const { shown, loading, error, retry } = useAgencyDirectory()
  const [filterCat, setFilterCat] = useState('all')
  const [search, setSearch] = useState('')

  useEffect(() => {
    setSEOMeta({
      title: 'Hitta byråer i Sverige – Jämför och välj rätt byrå | Updro',
      description: 'Hitta digitala byråer efter tjänst och stad. Granska profiler och verifieringsuppgifter, eller beskriv projektet gratis för att jämföra högst tre offerter.',
      canonical: 'https://updro.se/byraer',
    })
  }, [])

  const query = search.trim().toLocaleLowerCase('sv-SE')
  const filtered = shown.filter(agency => {
    if (filterCat !== 'all' && !(agency.categories || []).includes(filterCat)) return false
    const nameAndCity = [agency.profiles?.company_name, agency.profiles?.full_name, agency.profiles?.city].filter(Boolean).join(' ').toLocaleLowerCase('sv-SE')
    return !query || nameAndCity.includes(query)
  })

  return (
    <div className="updro-content-page agency-presentation min-h-screen flex flex-col">
      <Navbar />
      <main className="container agency-page flex-1">
        <header className="workspace-header">
          <div>
            <h1 className="workspace-title">Byråkatalogen</h1>
            <p className="agency-intro">Här hittar du byråer med profil på Updro. Jämför deras tjänster och presentationer och be om arbetsprover och referenser inför ditt val.</p>
          </div>
          <Button asChild className="workspace-pill workspace-pill--lime"><Link to={seoLeadPath(filterCat === 'all' ? undefined : filterCat)}>Jämför offerter gratis <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></Button>
        </header>

        <section aria-label="Filtrera byråkatalogen" className="agency-filters">
          <div className="workspace-filter-pills">
            <button type="button" className={'workspace-filter-chip' + (filterCat === 'all' ? ' is-active' : '')} aria-pressed={filterCat === 'all'} onClick={() => setFilterCat('all')}>Alla kompetenser</button>
            {quickCategories.map(category => <button key={category} type="button" className={'workspace-filter-chip' + (filterCat === category ? ' is-active' : '')} aria-pressed={filterCat === category} onClick={() => setFilterCat(category)}>{categoryLabel(category)}</button>)}
          </div>
          <div className="agency-search-controls">
            <Select value={filterCat} onValueChange={setFilterCat}>
              <SelectTrigger aria-label="Filtrera byråer efter kategori"><SelectValue placeholder="Alla kategorier" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Alla kategorier</SelectItem>
                {CATEGORIES.map(category => <SelectItem key={category} value={category}>{categoryLabel(category)}</SelectItem>)}
              </SelectContent>
            </Select>
            <div className="agency-search-field">
              <Search aria-hidden="true" className="h-4 w-4" />
              <Input type="search" aria-label="Sök byrå eller stad" placeholder="Sök byrå eller stad…" value={search} onChange={event => setSearch(event.target.value)} />
            </div>
          </div>
        </section>

        {error && <DirectoryStatus loading={false} error retry={retry} />}
        {!shown.length && (loading || error) ? loading && <DirectoryStatus loading error={false} retry={retry} /> : <>
          <p role="status" className="agency-result-count">{filtered.length} {filtered.length === 1 ? 'byråprofil' : 'byråprofiler'}{filterCat !== 'all' ? ' inom ' + categoryLabel(filterCat).toLocaleLowerCase('sv-SE') : ''}</p>
          {filtered.length === 0 ? (
            <div className="workspace-empty-state">
              <h2 className="workspace-subheading">Ingen profil matchar de valda filtren</h2>
              <p>Prova en annan tjänst eller stad. Många digitala projekt kan genomföras på distans.</p>
              <Button variant="outline" className="mt-5" onClick={() => { setFilterCat('all'); setSearch('') }}>Visa alla byråer</Button>
            </div>
          ) : (
            <ul className="agency-grid">
              {filtered.map(agency => {
                const profile = agency.profiles
                const name = profile?.company_name || profile?.full_name || 'Byrå'
                return <li key={agency.id}>
                  <Link to={`/byra/${agency.slug}`} className="workspace-card workspace-card--white agency-card">
                    <div className="agency-card-meta">
                      <span className="workspace-badge workspace-badge--lime">Byråprofil</span>
                      <span className="agency-location"><MapPin aria-hidden="true" className="h-3.5 w-3.5" />{profile?.city || 'Sverige'}</span>
                    </div>
                    <div className="agency-card-heading">
                      <span className="agency-logo agency-logo--small" aria-hidden="true">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" loading="lazy" decoding="async" /> : name[0]}</span>
                      <h2>{name}</h2>
                    </div>
                    {isUpdroOperatorAgency(agency) && <p className="text-sm text-muted-foreground">{UPDRO_OPERATOR_DISCLOSURE}</p>}
                    <p className="agency-card-services">{(agency.categories || []).slice(0, 3).map(categoryLabel).join(' · ')}</p>
                    {agency.bio && <p className="agency-card-bio">{agency.bio}</p>}
                    <div className="agency-card-evidence">
                      <RatingDisplay avgRating={agency.avg_rating || 0} reviewCount={agency.review_count || 0} />
                      {(agency.completed_projects ?? 0) > 0 && <span>{agency.completed_projects} genomförda uppdrag via Updro</span>}
                    </div>
                    <span className="agency-card-link">Visa byråprofil <ArrowRight aria-hidden="true" className="h-4 w-4" /></span>
                  </Link>
                </li>
              })}
            </ul>
          )}
        </>}

        <DirectoryLinks />
      </main>
      <Footer />
    </div>
  )
}

export default BrowseAgenciesPage
