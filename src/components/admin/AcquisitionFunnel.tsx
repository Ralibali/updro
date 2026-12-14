import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, CheckCircle2, Eye, FilePenLine, Send, Users } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/integrations/supabase/client'
import { groupAttributionRows, type AttributionRow } from '@/lib/attributionFunnel'

const sinceThirtyDays = () => new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
const countSessions = (rows: Array<{ session_id: string | null }>) => (
  new Set(rows.map(row => row.session_id).filter(Boolean)).size
)

const AcquisitionFunnel = () => {
  const since = useMemo(sinceThirtyDays, [])

  const viewsQuery = useQuery({
    queryKey: ['acquisition-funnel-page-views', since],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('page_views')
        .select('path, session_id')
        .gte('created_at', since)
      if (error) throw error
      if (!data) throw new Error('Trafikdata saknas')
      return data
    },
  })

  const eventsQuery = useQuery({
    queryKey: ['acquisition-funnel-click-events', since],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('click_events')
        .select('event_name, session_id')
        .gte('created_at', since)
      if (error) throw error
      if (!data) throw new Error('Formulärdata saknas')
      return data
    },
  })

  const projectsQuery = useQuery({
    queryKey: ['acquisition-funnel-projects', since],
    queryFn: async () => {
      const { count, error } = await supabase
        .from('projects')
        .select('id', { count: 'exact', head: true })
        .gte('created_at', since)
      if (error) throw error
      if (count === null) throw new Error('Projektantal saknas')
      return count
    },
  })
  const projectCount = projectsQuery.isError ? null : projectsQuery.data ?? null

  const attributionQuery = useQuery({
    queryKey: ['acquisition-funnel-attributions', since],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_attribution')
        .select('project_id, first_touch, latest_touch, projects(category)')
        .gte('created_at', since)
      if (error) throw error
      if (!data) throw new Error('Projektens källor saknas')
      return data as unknown as AttributionRow[]
    },
  })

  const outcomesQuery = useQuery({
    queryKey: ['acquisition-funnel-outcomes', since],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('project_outcomes')
        .select('outcome')
        .gte('created_at', since)
      if (error) throw error
      if (!data) throw new Error('Projektutfall saknas')
      return data
    },
  })

  const pageViews = viewsQuery.isError ? undefined : viewsQuery.data
  const events = eventsQuery.isError ? undefined : eventsQuery.data
  const hiredCount = outcomesQuery.isError || !outcomesQuery.data
    ? null
    : outcomesQuery.data.filter(outcome => outcome.outcome === 'hired').length

  const funnel = useMemo(() => {
    const visitors = pageViews ? countSessions(pageViews) : null
    const wizardVisitors = pageViews ? countSessions(pageViews.filter(view => view.path === '/publicera')) : null
    const started = events ? countSessions(events.filter(event => event.event_name === 'lead_started')) : null
    const detailsReached = events ? countSessions(events.filter(event => event.event_name === 'lead_step_completed')) : null
    const submitted = events ? countSessions(events.filter(event => event.event_name === 'lead_submitted')) : null

    return [
      { label: 'Uppmätta sessioner', value: visitors, source: 'Efter samtycke', icon: Users },
      { label: 'Såg formuläret', value: wizardVisitors, source: 'Uppmätta sessioner', icon: Eye },
      { label: 'Startade leadflödet', value: started, source: 'Uppmätta sessioner', icon: FilePenLine },
      { label: 'Nådde budget och kontakt', value: detailsReached, source: 'Uppmätta sessioner', icon: ArrowRight },
      { label: 'Skickade in', value: submitted, source: 'Uppmätta sessioner', icon: Send },
      { label: 'Projekt i databasen', value: projectCount, source: 'Registrerade i perioden', icon: Send },
      { label: 'Projekt med rapporterat anlitande', value: hiredCount, source: 'Rapporterade i perioden', icon: CheckCircle2 },
    ]
  }, [pageViews, events, projectCount, hiredCount])

  const grouped = useMemo(() => (
    attributionQuery.isError || !attributionQuery.data || projectCount === null
      ? null
      : groupAttributionRows(attributionQuery.data, projectCount)
  ), [attributionQuery.data, attributionQuery.isError, projectCount])

  const loading = viewsQuery.isLoading || eventsQuery.isLoading || projectsQuery.isLoading || outcomesQuery.isLoading
  const visitors = pageViews ? countSessions(pageViews) : null
  const failedSources = [
    viewsQuery.isError && 'trafik',
    eventsQuery.isError && 'formulärsteg',
    projectsQuery.isError && 'projektantal',
    outcomesQuery.isError && 'projektutfall',
  ].filter(Boolean)

  return (
    <Card className="mb-6 border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="font-display text-base">Förvärv och formulärsteg – senaste 30 dagarna</CardTitle>
        <p className="text-xs text-muted-foreground">
          Trafik och formulärsteg visar uppmätta sessioner efter samtycke till statistik.
          Antalen behöver inte avse samma sessioner genom varje steg.
        </p>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Hämtar förvärvsdata…</p>
        ) : (
          <>
            {failedSources.length > 0 && (
              <p role="alert" className="mb-4 rounded-xl border border-destructive/30 p-3 text-sm text-destructive">
                Kunde inte hämta {failedSources.join(', ')}. Berörda antal visas som okända.
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {funnel.map(step => (
                <div key={step.label} role="group" aria-label={step.label} className="rounded-xl border bg-card p-4">
                  <div className="flex items-center justify-between">
                    <step.icon className="h-4 w-4 text-primary" />
                    <span className="text-[10px] font-semibold text-muted-foreground">{step.source}</span>
                  </div>
                  <p className="mt-3 font-display text-2xl font-bold">{step.value ?? 'Okänt'}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{step.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 rounded-xl bg-muted/40 p-4 text-sm">
              {visitors === null ? (
                <p>Antalet uppmätta sessioner är okänt.</p>
              ) : visitors === 0 ? (
                <p>Inga uppmätta sessioner finns för perioden. Trafik utan statistiksamtycke ingår inte.</p>
              ) : (
                <p><strong>{visitors} uppmätta sessioner</strong> registrerades under perioden.</p>
              )}
              <p className="mt-2">
                {projectCount === null
                  ? 'Projektantalet kunde inte hämtas och är okänt.'
                  : `${projectCount} projekt registrerades i databasen under perioden.`}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Projekt och rapporterade anlitanden är separata antal för perioden.
                En konverteringsgrad kräver att samma projekt och sessioner följs genom hela flödet.
              </p>
            </div>

            <AttributionBreakdown grouped={grouped} totalProjects={projectCount} loading={attributionQuery.isLoading} error={attributionQuery.isError || projectsQuery.isError} />
          </>
        )}
      </CardContent>
    </Card>
  )
}

type GroupedAttribution = ReturnType<typeof groupAttributionRows>

const AttributionBreakdown = ({ grouped, totalProjects, loading, error }: {
  grouped: GroupedAttribution | null
  totalProjects: number | null
  loading: boolean
  error: boolean
}) => {
  if (loading) return <p className="mt-4 text-xs text-muted-foreground">Hämtar projektens källor…</p>
  if (error || !grouped || totalProjects === null) {
    return <p role="alert" className="mt-4 text-xs text-destructive">Projektens källor kunde inte hämtas. Fördelningen är okänd.</p>
  }
  if (totalProjects === 0) {
    return (
      <p className="mt-4 rounded-xl border border-dashed p-4 text-xs text-muted-foreground">
        Källor per projekt visas här när det finns registrerade projekt för perioden.
      </p>
    )
  }
  const sections: Array<{ title: string; rows: Array<{ label: string; count: number }> }> = [
    { title: 'Källa', rows: grouped.sources },
    { title: 'Medium', rows: grouped.mediums },
    { title: 'Kampanj', rows: grouped.campaigns },
    { title: 'Landningssida', rows: grouped.landings },
    { title: 'Kategori', rows: grouped.categories },
  ]
  const hasKnown = grouped.sources.some(row => row.label !== 'Okänd/organisk')

  return (
    <div className="mt-6 space-y-4">
      <h4 className="font-display text-sm font-semibold">Källor per projekt</h4>
      {!hasKnown && (
        <p className="rounded-xl border border-dashed p-3 text-xs text-muted-foreground">
          Ingen källinformation är registrerad för projekten. Okänd källa visar inte om trafiken var organisk eller kom från en kampanj.
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-5">
        {sections.map(section => (
          <div key={section.title} className="rounded-xl border bg-card p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{section.title}</p>
            <ul className="mt-2 space-y-1 text-sm">
              {section.rows.length === 0 ? (
                <li className="text-xs text-muted-foreground">Ingen data</li>
              ) : section.rows.slice(0, 6).map(row => (
                <li key={row.label} className="flex items-center justify-between gap-2">
                  <span className="truncate" title={row.label === 'Okänd/organisk' ? 'Uppgift saknas' : row.label}>{row.label === 'Okänd/organisk' ? 'Uppgift saknas' : row.label}</span>
                  <span className="font-mono text-xs text-muted-foreground">{row.count}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AcquisitionFunnel
