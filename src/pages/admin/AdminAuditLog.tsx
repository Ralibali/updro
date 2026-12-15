import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import type { Tables } from '@/integrations/supabase/types'
import { auditActionLabel, auditDetails, auditTargetLabel } from '@/lib/adminAuditPresentation'
import { AdminLayout } from './AdminDashboard'
import { Shield, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type AuditEntry = Pick<Tables<'audit_log'>, 'id' | 'admin_id' | 'action' | 'target_type' | 'details' | 'created_at'>

const AdminAuditLog = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [failed, setFailed] = useState(false)
  const [adminNames, setAdminNames] = useState<Map<string, string>>(new Map())

  const fetchEntries = useCallback(async () => {
    setLoading(true)
    setFailed(false)
    try {
      const { data, error } = await supabase.from('audit_log')
        .select('id, admin_id, action, target_type, details, created_at')
        .order('created_at', { ascending: false }).limit(200)
      if (error) throw error
      setEntries(data || [])
      setAdminNames(new Map())
      const ids = [...new Set((data || []).map(e => e.admin_id))]
      if (ids.length > 0) {
        const { data: profiles } = await supabase.from('profiles').select('id, full_name').in('id', ids)
        if (profiles) {
          const map = new Map<string, string>()
          profiles.forEach(p => map.set(p.id, p.full_name || 'Användare'))
          setAdminNames(map)
        }
      }
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void fetchEntries() }, [fetchEntries])

  const actionColor = (action: string) => {
    if (action.includes('create') || action.includes('add')) return 'bg-emerald-50 text-emerald-700'
    if (action.includes('delete') || action.includes('remove')) return 'bg-red-50 text-red-700'
    if (action.includes('update') || action.includes('edit')) return 'bg-amber-50 text-amber-700'
    return 'bg-muted text-muted-foreground'
  }

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold">Audit-logg</h1>
        <Button variant="outline" size="sm" onClick={fetchEntries} disabled={loading}>
          <RefreshCw className={cn('h-4 w-4 mr-1', loading && 'animate-spin')} />Uppdatera
        </Button>
      </div>
      <p className="mb-6 text-sm text-muted-foreground">Kontakter och fria texter från loggdetaljerna döljs i denna översikt.</p>

      {loading && entries.length === 0 ? (
        <p className="text-muted-foreground">Laddar...</p>
      ) : failed ? (
        <p role="alert" className="text-sm text-destructive">Loggen kunde inte hämtas. Försök igen med Uppdatera.</p>
      ) : entries.length === 0 ? (
        <p className="text-muted-foreground">Inga loggposter ännu. Admin-åtgärder loggas här automatiskt.</p>
      ) : (
        <div className="space-y-2">
          {entries.map(e => (
            <div key={e.id} className="bg-card rounded-xl border p-4 flex flex-wrap items-start gap-4">
              <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                <Shield className="h-5 w-5 text-muted-foreground" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cn('text-[10px] font-semibold rounded-full px-2 py-0.5', actionColor(e.action))}>
                    {auditActionLabel(e.action)}
                  </span>
                  <span className="text-[10px] font-semibold rounded-full px-2 py-0.5 bg-muted text-muted-foreground">{auditTargetLabel(e.target_type)}</span>
                </div>
                <p className="text-sm mt-1">
                  <span className="text-muted-foreground">Utförd av </span><span className="font-medium">{adminNames.get(e.admin_id) || 'Användare'}</span>
                </p>
                <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                  {auditDetails(e.details).map(detail => <div key={detail.label} className="flex gap-1"><dt>{detail.label}:</dt><dd>{detail.value}</dd></div>)}
                </dl>
              </div>
              <span className="text-[10px] text-muted-foreground whitespace-nowrap shrink-0">
                {new Date(e.created_at).toLocaleString('sv-SE')}
              </span>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}

export default AdminAuditLog
