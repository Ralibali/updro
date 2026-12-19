import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from '@/lib/router-compat'
import { ArrowRight, MapPin, Search, Unlock } from 'lucide-react'
import TrialBanner from '@/components/TrialBanner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import type { Tables } from '@/integrations/supabase/types'
import { BUDGET_LABELS, CATEGORIES, MAX_OFFERS_PER_PROJECT, categoryLabel, resolveCategory } from '@/lib/constants'
import { formatOfferDeadline, timeAgo } from '@/lib/dateUtils'
import { useOfferSlotRefresh } from '@/hooks/useOfferSlotRefresh'
import { projectCategoryValues, scoreProjectMatch } from '@/lib/projectMatching'
import { canReceiveOffer, getProjectSlotSummaries, hasReservedSlot, openSlots, type SlotSummary } from '@/lib/marketplaceActions'
import { numWord } from '@/lib/numberWords'

type Project = Tables<'projects'>

const views = [
  { key: 'alla', label: 'Alla uppdrag' },
  { key: 'matchade', label: 'Mina kategorier' },
  { key: 'upplasta', label: 'Upplåsta' },
] as const
type View = typeof views[number]['key']

const MatchedProjectsPage = () => {
  const { user, profile, supplierProfile, hasActiveSubscription, trialExpired } = useAuth()
  const [projects, setProjects] = useState<Project[]>([])
  const [unlocked, setUnlocked] = useState<Set<string>>(new Set())
  const [params, setParams] = useSearchParams()
  const view = views.find(item => item.key === params.get('vy'))?.key || 'alla'
  const setView = (key: View) => {
    const next = new URLSearchParams(params)
    if (key === 'alla') next.delete('vy')
    else next.set('vy', key)
    if (next.toString() !== params.toString()) setParams(next, { preventScrollReset: true })
  }
  const [filterCat, setFilterCat] = useState('all')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [reload, setReload] = useState(0)
  const [slots, setSlots] = useState<Map<string, SlotSummary> | null>(null)
  const userId = user?.id
  const matchedCategories = view === 'matchade' ? (supplierProfile?.categories || []).join('|') : ''
  const refresh = useCallback(() => setReload(n => n + 1), [])
  const deadlines = [...(slots?.values() || [])].filter(hasReservedSlot).map(slot => Date.parse(slot.myReservedUntil))
  useOfferSlotRefresh(Math.min(...deadlines), refresh)
  const remaining = (p: Project) => openSlots(p, slots?.get(p.id), MAX_OFFERS_PER_PROJECT)

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setLoading(true)
    setError(false)
    const load = async () => {
      try {
        let projectQuery = supabase.from('projects').select('*').eq('status', 'active').order('created_at', { ascending: false }).limit(100)
        if (matchedCategories) projectQuery = projectQuery.in('category', projectCategoryValues(matchedCategories.split('|')))
        const [projectResult, unlockResult] = await Promise.all([
          projectQuery,
          supabase.from('unlocked_leads').select('project_id, projects(*)').eq('supplier_id', userId),
        ])
        if (projectResult.error) throw projectResult.error
        if (unlockResult.error) throw unlockResult.error
        if (cancelled) return
        const saved = unlockResult.data || []
        const combined = new Map<string, Project>((projectResult.data || []).map(p => [p.id, p]))
        for (const row of saved) if (row.projects) combined.set(row.projects.id, row.projects)
        const visibleProjects = [...combined.values()].filter(p => p.buyer_id !== userId)
        const summaries = await getProjectSlotSummaries(visibleProjects.map(p => p.id))
        if (cancelled) return
        setSlots(summaries)
        setProjects(visibleProjects)
        setUnlocked(new Set(saved.map(row => row.project_id)))
      } catch { if (!cancelled) setError(true) }
      finally { if (!cancelled) setLoading(false) }
    }
    void load()
    return () => { cancelled = true }
  }, [userId, matchedCategories, reload])

  const categorySet = new Set<string>((supplierProfile?.categories || []).map(category => resolveCategory(category) || category))
  const query = search.trim().toLocaleLowerCase('sv-SE')
  // An agency's own unlocked project stays listed even when its reservation takes the last slot.
  const available = projects.filter(p => canReceiveOffer(p, slots?.get(p.id)))
  const scope = view === 'upplasta' ? projects.filter(p => unlocked.has(p.id))
    : view === 'matchade' ? available.filter(p => categorySet.has(resolveCategory(p.category) || p.category)) : available
  const visible = scope.filter(p => (filterCat === 'all' || resolveCategory(p.category) === filterCat) && (!query || [p.title, p.description, p.city, p.category, categoryLabel(p.category)].join(' ').toLocaleLowerCase('sv-SE').includes(query)))
    .map(project => ({ project, match: scoreProjectMatch(project, supplierProfile, profile) }))
    .sort((a,b) => (sort === 'match' ? b.match.score - a.match.score : 0) || Date.parse(b.project.created_at) - Date.parse(a.project.created_at))
  function availabilityLabel(project: Project) {
    const summary = slots?.get(project.id)
    if (project.status !== 'active') return 'Tar inte emot fler offerter'
    if (hasReservedSlot(summary)) return 'Er offertplats är reserverad till ' + formatOfferDeadline(summary.myReservedUntil)
    if (summary && remaining(project) === 0) return 'Alla offertplatser är tagna'
    if (unlocked.has(project.id)) return 'Upplåst av er'
    if (!summary) return 'Tillgängligheten kontrolleras vid upplåsning'
    const count = remaining(project)
    return numWord(count) + (count === 1 ? ' offertplats kvar' : ' offertplatser kvar')
  }
  const resetFilters = () => { setSearch(''); setFilterCat('all'); setView('alla') }

  return (
    <div className="space-y-6">
      <header className="workspace-header">
        <div className="min-w-0">
          <h1 className="workspace-title">Hitta uppdrag</h1>
          <p className="mt-3 text-sm text-muted-foreground">Läs brief och budget gratis. Lås upp kontakten när uppdraget passar er.</p>
        </div>
        <Button className="workspace-pill" asChild variant="outline"><Link to="/dashboard/supplier/fakturering">{hasActiveSubscription ? 'Månadskort aktivt' : trialExpired ? 'Se betalplan' : numWord(supplierProfile?.lead_credits || 0) + ' upplåsningskrediter'}</Link></Button>
      </header>
      <TrialBanner />
      <div className="workspace-filter-bar">
        <div className="workspace-filter-pills" role="group" aria-label="Vilka uppdrag vill du se?">
          {views.map(({key, label}) => <Button key={key} size="sm" variant="ghost" className="workspace-filter-chip" aria-pressed={view === key} onClick={() => setView(key)}>{label}</Button>)}
        </div>
        <div className="relative w-full sm:w-72">
          <Label htmlFor="project-search" className="sr-only">Sök uppdrag</Label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-3 h-4 w-4 text-muted-foreground" />
          <Input type="search" id="project-search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Sök titel, tjänst eller ort" className="workspace-search-input !pl-10" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:gap-4">
        <div className="min-w-0 sm:w-56"><Label htmlFor="project-category" className="text-xs text-muted-foreground">Kategori</Label><Select value={filterCat} onValueChange={setFilterCat}><SelectTrigger id="project-category" className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Alla kategorier</SelectItem>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{categoryLabel(c)}</SelectItem>)}</SelectContent></Select></div>
        <div className="min-w-0 sm:w-44"><Label htmlFor="project-sort" className="text-xs text-muted-foreground">Sortera</Label><Select value={sort} onValueChange={setSort}><SelectTrigger id="project-sort" className="mt-1"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="newest">Senaste först</SelectItem><SelectItem value="match">Bäst matchning</SelectItem></SelectContent></Select></div>
      </div>
      {loading ? <p role="status" className="workspace-card workspace-card--white text-sm text-muted-foreground">Hämtar uppdrag…</p> : error ? (
        <div role="alert" className="workspace-card workspace-card--white"><p>Uppdragen kunde inte hämtas.</p><Button variant="outline" onClick={() => setReload(n => n + 1)} className="workspace-pill mt-4">Försök igen</Button></div>
      ) : <>
        <p className="text-sm text-muted-foreground" role="status">{numWord(visible.length)} uppdrag visas · Högst tre byråer per uppdrag. En upplåsning reserverar en plats i {hasActiveSubscription ? 'tre dagar' : 'sju dagar'}.</p>
        {visible.length === 0 ? (
          <div className="workspace-empty-state">
            <Search aria-hidden="true" className="mx-auto mb-4 h-6 w-6" />
            <h2 className="workspace-subheading">{view === 'upplasta' ? 'Inga upplåsta uppdrag i urvalet' : view === 'matchade' && !categorySet.size ? 'Välj vad byrån arbetar med' : 'Inga uppdrag i urvalet just nu'}</h2>
            <p className="text-sm text-muted-foreground">{view === 'matchade' && !categorySet.size ? 'Lägg till kategorier i byråprofilen för att få ett relevant urval.' : 'Prova en annan kategori eller se alla tillgängliga uppdrag.'}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3"><Button className="workspace-pill" variant="outline" onClick={resetFilters}>Visa alla uppdrag</Button><Button className="workspace-pill" asChild variant="ghost"><Link to="/dashboard/supplier/profil">Ändra byråprofil</Link></Button></div>
          </div>
        ) : (
          <div>{visible.map(({project:p,match}) => (
            <article key={p.id} className="workspace-project-row">
              <div className="min-w-0">
                <p className="workspace-project-meta mb-2">{categoryLabel(p.category)}</p>
                <h2 className="workspace-project-title break-words"><Link to={'/dashboard/supplier/uppdrag/' + p.id} className="hover:underline">{p.title}</Link></h2>
                <p className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{p.description}</p>
                {match.reasons.length > 0 && <p className="mt-2 text-xs text-muted-foreground">{match.reasons.join(' · ')}</p>}
              </div>
              <div className="min-w-0">
                <p className="workspace-project-meta mb-1">Budget</p>
                <p className="text-sm font-semibold">{BUDGET_LABELS[p.budget_range] || 'Diskuteras'}</p>
                <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground"><MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />{p.city || 'Sverige'}</p>
              </div>
              <div className="min-w-0">
                <span className={'workspace-badge ' + (hasReservedSlot(slots?.get(p.id)) ? 'workspace-badge--warn' : '')}>{availabilityLabel(p)}</span>
              </div>
              <div className="workspace-project-meta">{timeAgo(p.created_at)}</div>
              <div className="min-w-0 space-y-2">
                <Button className="workspace-pill" asChild variant="outline" size="sm"><Link to={'/dashboard/supplier/uppdrag/' + p.id}>{unlocked.has(p.id) ? 'Kontakt och offert' : 'Visa uppdrag'}<ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link></Button>
                {unlocked.has(p.id) && <p className="flex items-center gap-1 text-xs text-muted-foreground"><Unlock aria-hidden="true" className="h-3 w-3 shrink-0" />Redan upplåst · ingen ny kredit</p>}
              </div>
            </article>
          ))}</div>
        )}
      </>}
    </div>
  )
}
export default MatchedProjectsPage
