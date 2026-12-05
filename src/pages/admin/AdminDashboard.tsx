import { Link } from 'react-router-dom'
import { supabase } from '@/integrations/supabase/client'
import DashboardLayout from '@/components/DashboardLayout'
import { Home, Users, ClipboardList, CreditCard, Settings, Bell, Building2, TrendingUp, BookOpen, Receipt, Shield, Eye, Megaphone, Sparkles, Activity, Search, Mail, BrainCircuit } from 'lucide-react'
import MarketplaceHealthPanel from '@/components/admin/MarketplaceHealthPanel'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { ArrowRight, RefreshCw, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { loadAdminOverview } from '@/lib/adminOverview'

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
  return <section className="mb-8 rounded-2xl border bg-card p-5">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="font-display font-semibold">Artiklar i publiceringsverktyget</h2><Link to="/admin/innehallsplan" className="text-xs underline underline-offset-2">Öppna innehållsplanen</Link></div>
    {isLoading ? <p className="text-sm text-muted-foreground">Hämtar innehållsstatus…</p> : isError ? <div role="alert"><p className="text-sm text-muted-foreground">Kunde inte hämta innehållsstatus.</p><Button size="sm" variant="outline" className="mt-2" onClick={() => refetch()}>Försök igen</Button></div> : <div className="grid grid-cols-3 gap-3">{['Publicerade', 'I kö', 'Att granska'].map((label, index) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 font-display text-2xl font-bold">{data?.[index]}</p></div>)}</div>}
    <p className="mt-4 text-xs text-muted-foreground">Visar databasens artikelkö. Guider som publiceras via kod ingår inte i dessa antal.</p>
  </section>
}

const AdminDashboard = () => {
  const { data, isLoading, isFetching, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => loadAdminOverview(supabase),
    retry: 1,
  })

  return (
    <AdminLayout>
      <div className="mx-auto max-w-7xl">
        <header className="updro-dashboard-heading">
          <h1>Adminöversikt</h1>
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}><RefreshCw className={cn('mr-2 h-4 w-4', isFetching && 'animate-spin')} />Uppdatera</Button>
        </header>

        {isLoading ? <div role="status" className="rounded-2xl border bg-card p-10 text-center text-muted-foreground">Hämtar adminöversikten…</div>
          : isError || !data ? <div role="alert" className="rounded-2xl border border-destructive/30 bg-card p-6"><h2 className="font-semibold">Översikten kunde inte hämtas</h2><p className="mt-2 text-sm text-muted-foreground">Statistiken är okänd tills anslutningen fungerar. Försök igen med Uppdatera.</p></div>
          : <>
            <section aria-labelledby="admin-next-step" className="mb-8 rounded-2xl border bg-card p-5 md:p-6">
              <h2 id="admin-next-step" className="font-display text-lg font-semibold">Att ta hand om</h2>
              <div className="mt-4 grid gap-3 lg:grid-cols-3">
                {[
                  { title: 'Uppdrag att granska', count: data.pendingProjects, text: 'Kontrollera briefen innan uppdraget öppnas.', href: '/admin/uppdrag?status=pending' },
                  { title: 'Gästleads utan uppdrag', count: data.orphanLeads, text: 'Kontrollera varför förfrågan saknar ett kopplat uppdrag.', href: '/admin/uppdrag' },
                  { title: 'Byråer att verifiera', count: data.unverifiedSuppliers, text: 'Granska företagsuppgifter och profilens innehåll.', href: '/admin/byraer?verifiering=vantar' },
                ].map(item => <Link key={item.title} to={item.href} className="group rounded-xl border p-4 transition-colors hover:border-foreground/40 hover:bg-muted/40"><div className="flex items-center justify-between gap-3"><span className="text-sm font-medium">{item.title}</span>{item.count > 0 ? <AlertCircle className="h-4 w-4 text-amber-600" /> : <ArrowRight className="h-4 w-4 text-muted-foreground" />}</div><p className="mt-3 font-display text-3xl font-bold">{item.count}</p><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{item.text}</p></Link>)}
              </div>
            </section>

            <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold">Marknadsplatsen i siffror</h2><p className="text-xs text-muted-foreground">Hämtat {new Date(dataUpdatedAt).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</p></div>
            <dl className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-3">
              {[
                { label: 'Användare', value: data.users },
                { label: 'Registrerade byråer', value: data.suppliers },
                { label: 'Uppdrag totalt', value: data.projects },
                { label: 'Aktiva uppdrag', value: data.activeProjects },
                { label: 'Offerter', value: data.offers },
                { label: 'Upplåsta leads', value: data.totalLeads },
              ].map(stat => (
                <div key={stat.label} className="updro-metric">
                  <dt className="text-sm text-muted-foreground">{stat.label}</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">{stat.value}</dd>
                </div>
              ))}
            </dl>
            <p className="mb-8 text-xs text-muted-foreground">Upplåsningar kan använda fria krediter och är inte ett intäktsmått. <Link to="/admin/stripe" className="underline underline-offset-2">Öppna betalningsloggen</Link>.</p>
            <div className="mb-8"><MarketplaceHealthPanel /></div>
            <div className="mb-8 grid gap-5 lg:grid-cols-2">
              <section className="rounded-2xl border bg-card p-5"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display font-semibold">Senaste användare</h2><Link to="/admin/anvandare" className="text-xs underline underline-offset-2">Visa alla</Link></div>
                {data.recentUsers.length === 0 ? <p className="text-sm text-muted-foreground">Inga användare registrerade ännu.</p> : <ul className="divide-y">{data.recentUsers.map(user => <li key={user.id}><Link to={`/admin/anvandare/${user.id}`} className="flex min-w-0 items-center justify-between gap-3 py-3"><span className="min-w-0 break-words text-sm font-medium">{user.company_name || user.full_name || 'Namnet saknas'}</span><span className="text-xs text-muted-foreground">{user.role === 'supplier' ? 'Byrå' : user.role === 'admin' ? 'Admin' : 'Beställare'}</span></Link></li>)}</ul>}
              </section>
              <section className="rounded-2xl border bg-card p-5"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-display font-semibold">Senaste uppdrag</h2><Link to="/admin/uppdrag" className="text-xs underline underline-offset-2">Visa alla</Link></div>
                {data.recentProjects.length === 0 ? <p className="text-sm text-muted-foreground">Inga uppdrag ännu. Gästleads utan kopplat uppdrag visas i arbetskön ovan.</p> : <ul className="divide-y">{data.recentProjects.map(project => <li key={project.id} className="py-3"><Link to={`/admin/uppdrag?uppdrag=${encodeURIComponent(project.id)}`} className="text-sm font-medium hover:underline">{project.title}</Link><p className="mt-1 text-xs text-muted-foreground">{project.status}</p></li>)}</ul>}
              </section>
            </div>
          </>}
        <ContentStatusWidget />
      </div>
    </AdminLayout>
  )
}

export default AdminDashboard
