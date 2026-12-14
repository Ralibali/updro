import { useRef, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { AdminLayout } from './AdminDashboard'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { notificationRecipientIds, type NotificationTarget } from '@/lib/adminNotifications'
import { toast } from 'sonner'
import { Eye, Send } from 'lucide-react'

type NotificationPreview = {
  userIds: string[]
  audience: string
  title: string
  message: string | null
  link: string | null
}

const audienceLabels: Record<NotificationTarget, string> = {
  all: 'Alla användare', suppliers: 'Alla byråer', buyers: 'Alla beställare', single: 'En specifik användare',
}

const AdminNotifications = () => {
  const [target, setTarget] = useState<NotificationTarget>('all')
  const [singleEmail, setSingleEmail] = useState('')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [link, setLink] = useState('')
  const [sending, setSending] = useState(false)
  const [preparing, setPreparing] = useState(false)
  const [preview, setPreview] = useState<NotificationPreview | null>(null)
  const inFlight = useRef(false)

  const handlePreview = async () => {
    if (inFlight.current) return
    if (!title.trim()) { toast.error('Ange en titel'); return }
    if (target === 'single' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(singleEmail.trim())) {
      toast.error('Ange mottagarens e-postadress')
      return
    }
    inFlight.current = true
    setPreparing(true)
    try {
      const userIds = await notificationRecipientIds(supabase, target, singleEmail)
      if (!userIds.length) {
        toast.error(target === 'single' ? 'Ingen användare hittades med den e-posten' : 'Inga mottagare hittades')
        return
      }
      setPreview({
        userIds,
        audience: target === 'single' ? singleEmail.trim() : audienceLabels[target],
        title: title.trim(), message: message.trim() || null, link: link.trim() || null,
      })
    } catch {
      toast.error('Kunde inte hämta mottagarna. Inget har skickats.')
    } finally {
      setPreparing(false)
      inFlight.current = false
    }
  }

  const handleSend = async () => {
    if (!preview || inFlight.current) return
    inFlight.current = true
    setSending(true)
    try {
      const { error } = await supabase.from('notifications').insert(preview.userIds.map(userId => ({
        user_id: userId, type: 'admin_message', title: preview.title, message: preview.message, link: preview.link,
      })))
      if (error) throw error
      toast.success(`Notifikation skapad för ${preview.userIds.length} användare.`)
      setPreview(null)
      setTitle(''); setMessage(''); setLink('')
    } catch {
      toast.error('Utskicket kunde inte bekräftas. Kontrollera notiserna innan du försöker igen.')
    } finally {
      setSending(false)
      inFlight.current = false
    }
  }

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl font-bold mb-6">Skicka notifikation</h1>

      <fieldset disabled={preparing || sending || !!preview} className="max-w-lg bg-card rounded-xl border p-6 space-y-4">
        <div>
          <Label htmlFor="notification-target">Mottagare</Label>
          <Select value={target} onValueChange={(value: NotificationTarget) => setTarget(value)}>
            <SelectTrigger id="notification-target" className="rounded-xl mt-1"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alla användare</SelectItem>
              <SelectItem value="suppliers">Alla byråer</SelectItem>
              <SelectItem value="buyers">Alla beställare</SelectItem>
              <SelectItem value="single">En specifik användare</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {target === 'single' && (
          <div>
            <Label htmlFor="notification-email">E-post</Label>
            <Input id="notification-email" type="email" value={singleEmail} onChange={e => setSingleEmail(e.target.value)} placeholder="namn@foretag.se" className="rounded-xl mt-1" />
          </div>
        )}

        <div>
          <Label htmlFor="notification-title">Titel *</Label>
          <Input id="notification-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Notifikationstitel" className="rounded-xl mt-1" />
        </div>

        <div>
          <Label htmlFor="notification-message">Meddelande</Label>
          <Textarea id="notification-message" value={message} onChange={e => setMessage(e.target.value)} placeholder="Valfritt meddelande..." className="rounded-xl mt-1" rows={3} />
        </div>

        <div>
          <Label htmlFor="notification-link">Länk (valfritt)</Label>
          <Input id="notification-link" value={link} onChange={e => setLink(e.target.value)} placeholder="/priser" className="rounded-xl mt-1" />
        </div>

        <Button onClick={handlePreview} disabled={preparing || sending} className="w-full rounded-xl">
          <Eye aria-hidden="true" className="h-4 w-4 mr-2" /> {preparing ? 'Hämtar mottagare...' : 'Förhandsgranska notifikation'}
        </Button>
      </fieldset>

      <AlertDialog open={!!preview} onOpenChange={open => { if (!open && !inFlight.current) setPreview(null) }}>
        <AlertDialogContent className="max-h-[90dvh] overflow-y-auto">
          <AlertDialogHeader>
            <AlertDialogTitle>Granska utskicket</AlertDialogTitle>
            <AlertDialogDescription>Kontrollera mottagare och innehåll. Notifikationen skickas först när du bekräftar.</AlertDialogDescription>
          </AlertDialogHeader>
          {preview && <>
            <div className="text-sm">
              <p className="font-medium">{preview.audience}</p>
              <p>{preview.userIds.length} mottagare</p>
            </div>
            <div className="rounded-xl border bg-muted/30 p-4 space-y-2 break-words">
              <h2 className="font-semibold">{preview.title}</h2>
              {preview.message && <p className="whitespace-pre-wrap text-sm">{preview.message}</p>}
              {preview.link && <p className="text-sm text-muted-foreground">Länk: {preview.link}</p>}
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={sending}>Tillbaka och ändra</AlertDialogCancel>
              <AlertDialogAction disabled={sending} onClick={event => { event.preventDefault(); void handleSend() }}>
                <Send aria-hidden="true" className="h-4 w-4 mr-2" />{sending ? 'Skickar...' : `Skicka till ${preview.userIds.length} användare`}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>}
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  )
}

export default AdminNotifications
