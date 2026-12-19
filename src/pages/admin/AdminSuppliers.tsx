import { useState } from 'react'
import { useSearchParams } from '@/lib/router-compat'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Tables, TablesUpdate } from '@/integrations/supabase/types'
import { supabase } from '@/integrations/supabase/client'
import { AdminLayout } from './AdminDashboard'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Search, Star, CheckCircle2, ExternalLink, Download, Plus, Minus, Coins } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { exportCsv } from '@/lib/exportCsv'

type Supplier = Tables<'supplier_profiles'> & {
  profiles: Pick<Tables<'profiles'>, 'full_name' | 'email' | 'company_name' | 'city' | 'phone'> | null
}
type ReviewFields = Pick<Supplier, 'is_verified' | 'has_fskatt' | 'credit_check_passed' | 'is_featured' | 'org_number' | 'plan' | 'lead_credits'>
type Review = { original: Supplier; changes: Partial<ReviewFields> }

const AdminSuppliers = () => {
  const [params, setParams] = useSearchParams()
  const reviewing = params.get('verifiering') === 'vantar'
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [review, setReview] = useState<Review | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [creditDialog, setCreditDialog] = useState<{ supplier: Supplier; amount: number } | null>(null)
  const [planFilter, setPlanFilter] = useState('all')

  const editSupplier = review && { ...review.original, ...review.changes }
  function updateDraft<K extends keyof ReviewFields>(field: K, value: ReviewFields[K]) {
    setReview(current => {
      if (!current) return current
      const changes = { ...current.changes }
      if (value === current.original[field]) delete changes[field]
      else changes[field] = value
      return { original: current.original, changes }
    })
  }

  const { data: suppliers = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-suppliers', reviewing],
    queryFn: async () => {
      let query = supabase.from('supplier_profiles')
        .select('*, profiles!supplier_profiles_id_fkey(full_name, email, company_name, city, phone)')
      if (reviewing) query = query.not('is_verified', 'is', true)
      const { data, error } = await query.order('created_at', { ascending: reviewing })
        .order('id', { ascending: true }).limit(500)
      if (error) throw error
      return data
    },
  })

  const refreshSuppliers = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: ['admin-suppliers'] }),
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] }),
  ])

  const filtered = suppliers.filter(s => {
    const matchesSearch = (s.profiles?.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.profiles?.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.profiles?.company_name || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.org_number || '').includes(search) ||
      s.slug.toLowerCase().includes(search.toLowerCase())
    const matchesPlan = planFilter === 'all' || (s.plan || 'none') === planFilter
    return matchesSearch && matchesPlan
  })

  const handleSave = async () => {
    if (!review || isSaving) return
    const { original } = review
    const changes: TablesUpdate<'supplier_profiles'> = { ...review.changes }
    if (Object.keys(changes).length === 0) {
      setReview(null)
      return
    }
    if ('has_fskatt' in changes) changes.has_fskatt_verified_at = changes.has_fskatt ? new Date().toISOString() : null
    if ('credit_check_passed' in changes) changes.credit_check_at = changes.credit_check_passed ? new Date().toISOString() : null
    setIsSaving(true)
    try {
      let update = supabase.from('supplier_profiles').update(changes).eq('id', original.id)
      if ('is_verified' in changes) update = update.is('is_verified', original.is_verified)
      const { data, error } = await update.select('id')
      if (error) throw error
      setReview(null)
      if (!data?.length) {
        toast.info('Byråns uppgifter har ändrats. Öppna byrån igen för att granska dem.')
      } else if (changes.is_verified === true) {
        const notice = await supabase.from('notifications').insert({
          user_id: original.id,
          type: 'supplier_verified',
          title: 'Din byrå är nu verifierad på Updro',
          message: 'Din byråprofil visas nu som verifierad för beställare.',
        })
        if (notice.error) toast.error('Byrån verifierades, men aviseringen kunde inte skickas.')
        else toast.success('Byrån har verifierats.')
      } else {
        toast.success('Byrå uppdaterad!')
      }
      await refreshSuppliers()
    } catch {
      toast.error('Kunde inte spara byrån.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleCreditAdjust = async () => {
    if (!creditDialog) return
    const newCredits = Math.max(0, (creditDialog.supplier.lead_credits || 0) + creditDialog.amount)
    const { error } = await supabase.from('supplier_profiles').update({ lead_credits: newCredits }).eq('id', creditDialog.supplier.id)
    if (error) { toast.error('Kunde inte uppdatera credits'); return }

    // Notify supplier
    const action = creditDialog.amount > 0 ? 'lagt till' : 'dragit av'
    await supabase.from('notifications').insert({
      user_id: creditDialog.supplier.id,
      type: 'credit_adjustment',
      title: `Lead-credits ${action}`,
      message: `Admin har ${action} ${Math.abs(creditDialog.amount)} lead-credits. Ditt nya saldo: ${newCredits} credits.`,
      link: '/dashboard/supplier/fakturering',
    })

    toast.success(`Credits uppdaterade: ${newCredits}`)
    setCreditDialog(null)
    void refreshSuppliers()
  }

  const handleExport = () => {
    exportCsv(filtered.map(s => ({
      Byrå: s.profiles?.company_name || s.profiles?.full_name || s.slug,
      'E-post': s.profiles?.email || '–',
      Telefon: s.profiles?.phone || '–',
      Stad: s.profiles?.city || '–',
      'Org.nr': s.org_number || '–',
      Plan: s.plan || 'none',
      Credits: s.lead_credits || 0,
      Betyg: s.avg_rating || 0,
      Omdömen: s.review_count || 0,
      Projekt: s.completed_projects || 0,
      Verifierad: s.is_verified ? 'Ja' : 'Nej',
    })), 'byraer')
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-2xl font-bold">Byråer</h1>
        <div className="flex w-full flex-wrap items-end gap-3">
          <label className="grid gap-1 text-xs font-medium">Verifiering
            <select className="h-10 rounded-xl border bg-background px-3 text-sm" value={reviewing ? 'vantar' : 'alla'} onChange={event => {
              const next = new URLSearchParams(params)
              if (event.target.value === 'vantar') next.set('verifiering', 'vantar')
              else next.delete('verifiering')
              setParams(next)
            }}>
              <option value="alla">Alla byråer</option>
              <option value="vantar">Väntar på verifiering</option>
            </select>
          </label>
          <div className="flex flex-wrap gap-1">
            {['all', 'none', 'trial', 'monthly', 'lead'].map(p => (
              <Button key={p} size="sm" variant={planFilter === p ? 'default' : 'outline'} className="rounded-xl text-xs" onClick={() => setPlanFilter(p)}>
                {p === 'all' ? 'Alla' : p}
              </Button>
            ))}
          </div>
          <div className="relative min-w-0 w-full sm:w-56">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Sök byrå eller organisationsnummer" placeholder="Sök byrå / org.nr..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10 rounded-xl" />
          </div>
          <Button size="sm" variant="outline" className="rounded-xl" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" />CSV
          </Button>
        </div>
      </div>
      {reviewing && <h2 className="mb-3 text-lg font-semibold">Väntar på verifiering</h2>}
      <div className="bg-card rounded-xl border overflow-x-auto">
        <table className="block w-full text-sm lg:table lg:min-w-[900px]">
          <thead className="sr-only lg:not-sr-only lg:table-header-group"><tr className="border-b bg-muted/50">
            <th className="text-left p-3 font-medium">Byrå</th>
            <th className="text-left p-3 font-medium">Org.nr</th>
            <th className="text-left p-3 font-medium">Kontakt</th>
            <th className="text-left p-3 font-medium">Plan</th>
            <th className="text-left p-3 font-medium">Credits</th>
            <th className="text-left p-3 font-medium">Betyg</th>
            <th className="text-left p-3 font-medium">Verifiering</th>
            <th className="text-left p-3 font-medium">Åtgärd</th>
          </tr></thead>
          <tbody className="block lg:table-row-group">
            {filtered.map(s => (
              <tr key={s.id} className="grid grid-cols-2 items-start gap-2 border-b p-3 last:border-0 hover:bg-muted/30 lg:table-row lg:p-0">
                <td className="min-w-0 break-words lg:p-3">
                  <p className="font-medium">{s.profiles?.company_name || s.profiles?.full_name || s.slug}</p>
                  <p className="text-xs text-muted-foreground">{s.profiles?.city}</p>
                </td>
                <td className="min-w-0 text-muted-foreground font-mono text-xs lg:p-3"><span className="block font-sans lg:hidden">Org.nr</span>{s.org_number || '–'}</td>
                <td className="min-w-0 break-words text-muted-foreground text-xs lg:p-3"><span className="block lg:hidden">Kontakt</span>
                  <p>{s.profiles?.email}</p>
                  <p>{s.profiles?.phone}</p>
                </td>
                <td className="min-w-0 break-words lg:p-3">
                  <span className="block text-xs text-muted-foreground lg:hidden">Plan</span>
                  <span className="text-xs font-semibold bg-primary/10 text-primary rounded-full px-2 py-0.5 capitalize">{s.plan || 'none'}</span>
                </td>
                <td className="min-w-0 break-words lg:p-3">
                  <span className="block text-xs text-muted-foreground lg:hidden">Lead-credits</span>
                  <div className="flex items-center gap-1">
                    <span className="font-medium">{s.lead_credits || 0}</span>
                    <Button size="icon" variant="ghost" className="h-8 w-8" aria-label="Justera lead-credits" onClick={() => setCreditDialog({ supplier: s, amount: 1 })}>
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </td>
                <td className="min-w-0 break-words lg:p-3">
                  <span className="block text-xs text-muted-foreground lg:hidden">Betyg</span>
                  <span className="flex items-center gap-1 text-sm">
                    <Star className="h-3 w-3 text-yellow-500 fill-yellow-500" />
                    {s.avg_rating || 0} ({s.review_count || 0})
                  </span>
                </td>
                <td className="min-w-0 break-words lg:p-3">
                  <div className="flex flex-col gap-0.5 text-xs">
                    {s.is_verified && <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Verifierad</span>}
                    {s.has_fskatt && <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> F-skatt</span>}
                    {s.credit_check_passed && <span className="text-emerald-600 flex items-center gap-1"><CheckCircle2 className="h-3 w-3" /> Kreditkoll</span>}
                    {!s.is_verified && <span className="text-muted-foreground">Ej verifierad</span>}
                  </div>
                </td>
                <td className="col-start-2 row-start-1 justify-self-end lg:p-3">
                  <Button size="sm" variant="outline" className="rounded-xl text-xs" onClick={() => setReview({ original: s, changes: {} })}>
                    {reviewing ? 'Granska' : 'Redigera'}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {isLoading && <p role="status" className="p-6 text-muted-foreground">Hämtar byråer…</p>}
        {isError && <div role="alert" className="space-y-2 p-6"><p>Kunde inte hämta byråerna.</p><Button variant="outline" onClick={() => refetch()}>Försök igen</Button></div>}
        {!isLoading && !isError && filtered.length === 0 && <p role="status" className="p-6 text-muted-foreground">{reviewing && !search && planFilter === 'all' ? 'Inga byråer väntar på verifiering.' : 'Inga byråer hittades.'}</p>}
      </div>

      {/* Credit adjustment dialog */}
      <Dialog open={!!creditDialog} onOpenChange={() => setCreditDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Coins className="h-5 w-5" /> Justera lead-credits</DialogTitle>
          </DialogHeader>
          {creditDialog && (
            <div className="space-y-4 mt-2">
              <p className="text-sm text-muted-foreground">
                <strong>{creditDialog.supplier.profiles?.company_name || creditDialog.supplier.profiles?.full_name}</strong>
                <br />Nuvarande saldo: <strong>{creditDialog.supplier.lead_credits || 0}</strong> credits
              </p>
              <div className="flex items-center gap-3">
                <Button size="icon" variant="outline" className="rounded-xl" onClick={() => setCreditDialog({ ...creditDialog, amount: creditDialog.amount - 1 })}>
                  <Minus className="h-4 w-4" />
                </Button>
                <Input type="number" className="text-center rounded-xl" value={creditDialog.amount} onChange={e => setCreditDialog({ ...creditDialog, amount: parseInt(e.target.value) || 0 })} />
                <Button size="icon" variant="outline" className="rounded-xl" onClick={() => setCreditDialog({ ...creditDialog, amount: creditDialog.amount + 1 })}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-center">
                Nytt saldo: <strong>{Math.max(0, (creditDialog.supplier.lead_credits || 0) + creditDialog.amount)}</strong> credits
                <span className={cn('ml-2 text-xs', creditDialog.amount > 0 ? 'text-emerald-600' : creditDialog.amount < 0 ? 'text-destructive' : '')}>
                  ({creditDialog.amount > 0 ? '+' : ''}{creditDialog.amount})
                </span>
              </p>
              <Button onClick={handleCreditAdjust} className="w-full rounded-xl">Bekräfta</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editSupplier} onOpenChange={open => { if (!open && !isSaving) setReview(null) }}>
        <DialogContent aria-describedby={undefined} className="max-h-[90dvh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {reviewing ? 'Granska' : 'Redigera'} {editSupplier?.profiles?.company_name || editSupplier?.profiles?.full_name || editSupplier?.slug}
            </DialogTitle>
          </DialogHeader>
          {editSupplier && (
            <div className="space-y-5 mt-2">
              <div>
                <Label className="text-sm font-medium" htmlFor="org-number">Organisationsnummer</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="org-number"
                    value={editSupplier.org_number || ''}
                    onChange={e => updateDraft('org_number', e.target.value)}
                    placeholder="XXXXXX-XXXX"
                    className="rounded-xl"
                  />
                  {editSupplier.org_number && (
                    <a href={`https://www.allabolag.se/${(editSupplier.org_number || '').replace('-', '')}`} target="_blank" rel="noopener noreferrer">
                      <Button size="sm" variant="outline" className="rounded-xl whitespace-nowrap">
                        <ExternalLink className="h-3 w-3 mr-1" /> Allabolag
                      </Button>
                    </a>
                  )}
                </div>
              </div>

              <div className="space-y-4 border rounded-xl p-4">
                <h4 className="font-semibold text-sm">Verifiering</h4>
                <div className="flex items-center justify-between">
                  <Label className="text-sm" htmlFor="is_verified">Verifierad byrå</Label>
                  <Switch id="is_verified" checked={editSupplier.is_verified || false} onCheckedChange={v => updateDraft('is_verified', v)} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm" htmlFor="has_fskatt">Godkänd F-skatt & moms</Label>
                  <Switch id="has_fskatt" checked={editSupplier.has_fskatt || false} onCheckedChange={v => updateDraft('has_fskatt', v)} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm" htmlFor="credit_check_passed">Godkänd kreditkontroll</Label>
                  <Switch id="credit_check_passed" checked={editSupplier.credit_check_passed || false} onCheckedChange={v => updateDraft('credit_check_passed', v)} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-sm" htmlFor="is_featured">Framhävd (featured)</Label>
                  <Switch id="is_featured" checked={editSupplier.is_featured || false} onCheckedChange={v => updateDraft('is_featured', v)} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-sm font-medium">Plan</Label>
                  <select
                    className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-background"
                    value={editSupplier.plan || 'none'}
                    onChange={e => updateDraft('plan', e.target.value)}
                  >
                    <option value="none">Ingen</option>
                    <option value="trial">Trial</option>
                    <option value="monthly">Månadskort</option>
                    <option value="lead">Pay per lead</option>
                    <option value="payg">Pay as you go</option>
                    <option value="standard">Standard</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
                <div>
                  <Label className="text-sm font-medium">Lead credits</Label>
                  <Input
                    type="number"
                    className="mt-1 rounded-xl"
                    value={editSupplier.lead_credits || 0}
                    onChange={e => updateDraft('lead_credits', parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setReview(null)} disabled={isSaving}>Avbryt</Button>
                <Button className="flex-1 rounded-xl" onClick={handleSave} disabled={isSaving}>{isSaving ? 'Sparar…' : 'Spara ändringar'}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  )
}

export default AdminSuppliers
