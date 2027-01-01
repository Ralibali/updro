import { Link } from '@/lib/router-compat'
import { supabase } from '@/integrations/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'
import { Home, Users, ClipboardList, CreditCard, Settings, Bell, Building2, TrendingUp, BookOpen, Receipt, Shield, Eye, Megaphone, Sparkles, Activity, Search, Mail, BrainCircuit } from 'lucide-react'
import MarketplaceHealthPanel from '@/components/admin/MarketplaceHealthPanel'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { loadAdminOverview } from '@/lib/adminOverview'
import './adminOverview.css'

const navItems = [
  { label: 'Översikt', href: '/admin', icon: Home },
  { label: 'Uppdrag', href: '/admin/uppdrag', icon: ClipboardList },
  { label: 'Byråer', href: '/admin/byraer', icon: Building2 },
  { label: 'Offerter', href: '/admin/offerter', icon: CreditCard },
  { label: 'Statistik', href: '/admin/statistik', icon: TrendingUp },
  { label: 'Besökare', href: '/admin/besokare', icon: Eye },
  { label: 'Användare', href: '/admin/anvandare', icon: Users },
  { label: 'Guider', href: '/admin/guider', icon: BookOpen },
  { label: 'Artikelgenerator', href: '/admin/artikelgenerator', icon: Sparkles },
  { label: 'Innehållsplan', href: '/admin/innehallsplan', icon: ClipboardList },
  { label: 'Prospektering', href: '/admin/prospektering', icon: Search },
  { label: 'Google Ads', href: '/admin/ads-ai', icon: Megaphone },
  { label: 'AI-synlighet', href: '/admin/ai-synlighet', icon: BrainCircuit },
  { label: 'Nyhetsbrev', href: '/admin/nyhetsbrev', icon: Mail },
  { label: 'Stripe-logg', href: '/admin/stripe', icon: Receipt },
  { label: 'Audit-logg', href: '/admin/audit', icon: Shield },
  { label: 'Notifikationer', href: '/admin/notifikationer', icon: Bell },
  { label: 'Utbud & efterfrågan', href: '/admin/marketplace-health', icon: Activity },
  { label: 'Edge-funktioner', href: '/admin/edge-funktioner', icon: Activity },
  { label: 'Inställningar', href: '/admin/installningar', icon: Settings },
]

export const AdminLayout = ({ children }: { children: React.ReactNode }) => (
  <DashboardLayout title="Administration" navItems={navItems}>{children}</DashboardLayout>
)

const ContentStatusWidget = () => {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-content-status'],
    queryFn: async () => {
      const results = await Promise.all([
        supabase.from('articles').select('id', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('article_queue').select('id', { count: 'exact', head: true }).eq('status', 'queued'),
        supabase.from('article_queue').select('id', { count: 'exact', head: true }).eq('status', 'ready_for_review'),
      ])
      return results.map(result => {
        if (result.error) throw result.error
        if (result.count == null) throw new Error('Antal saknas')
        return result.count
      })
    },
  })
  return <section className="workspace-card workspace-card--white admin-content-status">
    <div className="admin-section-heading"><h2 className="workspace-subheading">Artiklar i publiceringsverktyget</h2><Link to="/admin/innehallsplan" className="admin-text-link">Öppna innehållsplanen <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div>
    {isLoading ? <p role="status" className="text-sm text-muted-foreground">Hämtar innehållsstatus…</p> : isError ? <div role="alert"><p className="text-sm text-muted-foreground">Kunde inte hämta innehållsstatus.</p><Button size="sm" variant="outline" className="mt-2" onClick={() => refetch()}>Försök igen</Button></div> : <dl className="admin-content-counts">{['Publicerade', 'I kö', 'Att granska'].map((label, index) => <div key={label}><dt>{label}</dt><dd>{data?.[index]}</dd></div>)}</dl>}
    <p className="mt-5 text-xs text-muted-foreground">Visar databasens artikelkö. Guider som publiceras via kod ingår inte i dessa antal.</p>
  </section>
}

const projectStatusLabels: Record<string, string> = { pending: 'Väntar på granskning', active: 'Öppet för offerter', closed: 'Stängt', rejected: 'Avvisat', completed: 'Slutfört', draft: 'Utkast' }

const AdminDashboard = () => {
  const { data, isLoading, isFetching, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => loadAdminOverview(supabase),
    retry: 1,
  })

  return (
    <AdminLayout>
      <div className="admin-overview">
        <header className="workspace-header">
          <h1 className="workspace-title">Adminöversikt</h1>
          <div className="workspace-actions">
            <Button variant="outline" className="workspace-pill" onClick={() => refetch()} disabled={isFetching}><RefreshCw aria-hidden="true" className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />Uppdatera</Button>
            {!!data?.unverifiedSuppliers && <Button asChild className="workspace-pill workspace-pill--lime"><Link to="/admin/byraer?verifiering=vantar">Granska byråer <ArrowRight aria-hidden="true" className="ml-2 h-4 w-4" /></Link></Button>}
          </div>
        </header>

        {isLoading ? <div role="status" className="workspace-card text-center text-muted-foreground">Hämtar adminöversikten…</div>
          : isError || !data ? <div role="alert" className="workspace-card workspace-card--white"><h2 className="workspace-subheading">Översikten kunde inte hämtas</h2><p className="text-sm text-muted-foreground">Statistiken är okänd tills anslutningen fungerar. Försök igen med Uppdatera.</p></div>
          : <>
            <div className="admin-summary-grid">
              {[
                { label: 'Verifieringskö', value: data.unverifiedSuppliers, text: 'Byråer väntar på granskning', href: '/admin/byraer?verifiering=vantar' },
                { label: 'Aktiva uppdrag', value: data.activeProjects, text: 'Öppna för offerter', href: '/admin/uppdrag?status=active' },
                { label: 'Offerter', value: data.offers, text: 'Alla inskickade offerter', href: '/admin/offerter' },
              ].map((item, index) => <Link key={item.label} to={item.href} className={cn('workspace-card admin-summary', index === 0 && 'workspace-card--dark')}>
                <span className="workspace-stat-label">{item.label}</span><strong className="workspace-stat-value">{item.value}</strong>
                <span className="admin-summary-footer"><span className="workspace-stat-sub">{item.text}</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></span>
              </Link>)}
            </div>

            <section aria-labelledby="admin-next-step" className="workspace-card workspace-card--white admin-action-queue">
              <h2 id="admin-next-step" className="workspace-subheading">Att ta hand om</h2>
              {[
                { title: 'Uppdrag att granska', count: data.pendingProjects, text: 'Kontrollera briefen innan uppdraget öppnas.', href: '/admin/uppdrag?status=pending' },
                { title: 'Gästleads utan uppdrag', count: data.orphanLeads, text: 'Kontrollera varför förfrågan saknar ett kopplat uppdrag.', href: '/admin/uppdrag?vy=gastleads' },
                { title: 'Byråer att verifiera', count: data.unverifiedSuppliers, text: 'Granska företagsuppgifter och profilens innehåll.', href: '/admin/byraer?verifiering=vantar' },
              ].map(item => <Link key={item.title} to={item.href} className="workspace-next-step admin-queue-row">
                <div><h3>{item.title}</h3><p>{item.text}</p></div>
                <span className="admin-queue-action"><span className={cn('workspace-badge', (item.count ?? 0) > 0 && 'workspace-badge--warn')}>{item.count} väntar</span><ArrowRight aria-hidden="true" className="h-4 w-4" /></span>
              </Link>)}
            </section>

            <section className="admin-marketplace" aria-labelledby="admin-marketplace-title">
              <div className="admin-section-heading"><h2 id="admin-marketplace-title" className="workspace-subheading">Marknadsplatsen i siffror</h2><p className="text-xs text-muted-foreground">Hämtat {new Date(dataUpdatedAt).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</p></div>
              <dl className="admin-totals">
                {[
                  { label: 'Användare', value: data.users },
                  { label: 'Registrerade byråer', value: data.suppliers },
                  { label: 'Uppdrag totalt', value: data.projects },
                  { label: 'Upplåsta leads', value: data.totalLeads },
                ].map(stat => <div key={stat.label}><dt>{stat.label}</dt><dd>{stat.value}</dd></div>)}
              </dl>
              <p className="mt-4 text-xs text-muted-foreground">Upplåsningar kan använda fria krediter. <Link to="/admin/stripe" className="underline underline-offset-2">Se intäkter i betalningsloggen</Link>.</p>
            </section>

            <div className="admin-activity-grid">
              <section className="workspace-card workspace-card--white">
                <div className="admin-section-heading"><h2 className="workspace-subheading">Senaste uppdrag</h2><Link to="/admin/uppdrag" className="admin-text-link">Visa alla <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div>
                {data.recentProjects.length === 0 ? <p className="text-sm text-muted-foreground">Inga uppdrag ännu. Gästleads utan kopplat uppdrag visas i arbetskön ovan.</p> : <ul className="admin-recent-list">{data.recentProjects.map(project => <li key={project.id}>
                  <Link to={`/admin/uppdrag?uppdrag=${encodeURIComponent(project.id)}`}><span><strong>{project.title}</strong><small>{projectStatusLabels[project.status ?? ''] || project.status}</small></span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
                </li>)}</ul>}
              </section>
              <section className="workspace-card workspace-card--white">
                <div className="admin-section-heading"><h2 className="workspace-subheading">Senaste användare</h2><Link to="/admin/anvandare" className="admin-text-link">Visa alla <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link></div>
                {data.recentUsers.length === 0 ? <p className="text-sm text-muted-foreground">Inga användare registrerade ännu.</p> : <ul className="admin-recent-list">{data.recentUsers.map(user => <li key={user.id}>
                  <Link to={`/admin/anvandare/${user.id}`}><span><strong>{user.company_name || user.full_name || 'Namnet saknas'}</strong><small>{user.role === 'supplier' ? 'Byrå' : user.role === 'admin' ? 'Admin' : 'Beställare'}</small></span><ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
                </li>)}</ul>}
              </section>
            </div>
            <div className="admin-market-health"><MarketplaceHealthPanel /></div>
          </>}
        <ContentStatusWidget />
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard
