import { useState, useEffect, useRef } from 'react'
import { Bell } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { useNavigate } from '@/lib/router-compat'
import { timeAgo } from '@/lib/dateUtils'
import { safeInternalPath } from '@/lib/authRedirect'

interface Notif {
  id: string
  title: string
  message: string | null
  link: string | null
  is_read: boolean
  created_at: string
  type: string
}

const NotificationBell = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const userId = user?.id
  const [notifications, setNotifications] = useState<Notif[]>([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [readError, setReadError] = useState<string | null>(null)
  const [markingId, setMarkingId] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const activeUser = useRef(userId)

  useEffect(() => {
    activeUser.current = userId
    if (!userId) return
    let cancelled = false
    setLoading(true)
    setLoadError(false)
    setReadError(null)
    const loadNotifications = async () => {
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select('*')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(10)
        if (error) throw error
        if (!cancelled) setNotifications((data || []) as Notif[])
      } catch {
        if (!cancelled) setLoadError(true)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void loadNotifications()

    const channel = supabase
      .channel('notif-' + userId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (payload) => {
        if (!cancelled) setNotifications(prev => [payload.new as Notif, ...prev.filter(item => item.id !== payload.new["id"]).slice(0, 9)])
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, (payload) => {
        // Reading a conversation marks its notice read outside this component.
        // Keep the bell in sync without bringing older notices into this list.
        if (!cancelled) setNotifications(prev => prev.map(item => item.id === payload.new["id"] ? payload.new as Notif : item))
      })
      .subscribe()

    return () => {
      cancelled = true
      activeUser.current = undefined
      void supabase.removeChannel(channel)
    }
  }, [userId, attempt])

  const unread = notifications.filter(n => !n.is_read).length

  const markRead = async (id: string, link: string | null) => {
    if (!userId || markingId) return
    const target = safeInternalPath(link)
    if (link && !target) { setReadError('Länken i notisen är ogiltig.'); return }
    setMarkingId(id)
    setReadError(null)
    try {
      const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', id).eq('user_id', userId)
      if (activeUser.current !== userId) return
      if (error) throw error
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
      if (target) { navigate(target); setOpen(false) }
    } catch {
      if (activeUser.current === userId) setReadError('Notisen kunde inte öppnas. Försök igen.')
    } finally {
      if (activeUser.current === userId) setMarkingId(null)
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-11 w-11" aria-label={unread > 0 ? `Notiser (${unread} olästa)` : 'Notiser'}>
          <Bell className="h-5 w-5" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground flex items-center justify-center">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(20rem,calc(100vw-2rem))] p-0" align="end">
        <div className="p-3 border-b font-display font-semibold text-sm">Notiser</div>
        <div className="max-h-80 overflow-y-auto">
          {readError && <p role="alert" className="p-3 text-sm text-destructive">{readError}</p>}
          {loading ? <p role="status" className="p-4 text-sm text-muted-foreground">Hämtar notiser…</p> : loadError ? (
            <div className="p-4">
              <p role="alert" className="text-sm">Notiserna kunde inte hämtas.</p>
              <Button variant="outline" size="sm" className="mt-3 min-h-11" onClick={() => setAttempt(value => value + 1)}>Försök igen</Button>
            </div>
          ) : notifications.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground text-center">Inga notiser ännu</p>
          ) : notifications.map(n => (
            <button
              key={n.id}
              onClick={() => void markRead(n.id, n.link)}
              disabled={Boolean(markingId)}
              aria-busy={markingId === n.id || undefined}
              className={`w-full min-h-11 text-left p-3 border-b last:border-0 hover:bg-muted/50 transition-colors disabled:opacity-60 ${!n.is_read ? 'bg-primary/5' : ''}`}
            >
              <p className="text-sm font-medium">{n.title}</p>
              {n.message && <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>}
              <p className="text-xs text-muted-foreground mt-1">{timeAgo(n.created_at || '')}</p>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

export default NotificationBell
