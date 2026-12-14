import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useOutletContext, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { timeAgo } from '@/lib/dateUtils'
import { numWord } from '@/lib/numberWords'
import { readOfferQuestion } from '@/lib/offerClarification'
import type { ChatDrafts } from '@/components/ChatDraftsOutlet'
import {
  MAX_MESSAGE_LENGTH, belongsToConversation, conversationKey, loadChatParty, loadConversations, loadThread,
  markConversationRead, mergeMessages, sendChatMessage, type ChatMessage, type ChatRole, type Conversation,
} from '@/lib/chat'

interface Thread {
  key: string
  state: 'loading' | 'ready' | 'error'
  messages: ChatMessage[]
}

const emptyMessages: ChatMessage[] = []

const ChatPage = () => {
  const { user, profile } = useAuth()
  const role: ChatRole = profile?.role === 'supplier' ? 'supplier' : 'buyer'
  const [searchParams, setSearchParams] = useSearchParams()
  const { state: navigationState } = useLocation()
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [listState, setListState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [draftConversation, setDraftConversation] = useState<Conversation | null>(null)
  const [openError, setOpenError] = useState('')
  const [thread, setThread] = useState<Thread | null>(null)
  const { drafts, setDrafts, pendingSends, setPendingSends } = useOutletContext<ChatDrafts>()
  const bottomRef = useRef<HTMLDivElement>(null)
  const userId = user?.id
  const activeUser = useRef<string | null>(null)
  const listRequest = useRef(0)
  const listRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const receiveThreadMessage = useRef<((message: ChatMessage) => void) | null>(null)
  const visibleThread = thread?.key === activeKey ? thread : null
  const threadState = visibleThread?.state ?? 'loading'
  const messages = visibleThread?.messages ?? emptyMessages
  const newMsg = activeKey ? drafts[activeKey] ?? '' : ''
  const sending = !!activeKey && pendingSends.has(activeKey)

  const activeConvo = useMemo(() => {
    if (!activeKey) return null
    return conversations.find(c => conversationKey(c.projectId, c.otherId) === activeKey)
      || (draftConversation && conversationKey(draftConversation.projectId, draftConversation.otherId) === activeKey ? draftConversation : null)
  }, [activeKey, conversations, draftConversation])

  const refreshConversations = useCallback(async () => {
    if (!userId) return
    const request = ++listRequest.current
    try {
      const next = await loadConversations(userId)
      if (request !== listRequest.current || activeUser.current !== userId) return
      setConversations(next)
      setListState('ready')
    } catch {
      if (request === listRequest.current && activeUser.current === userId) setListState('error')
    }
  }, [userId])
  const cancelListRequests = useCallback(() => { listRequest.current++ }, [])

  // A burst of messages (or the send response plus its realtime echo) needs
  // one authoritative unread/name refresh, without replacing the open thread.
  const queueConversationRefresh = useCallback(() => {
    if (!userId || activeUser.current !== userId) return
    if (listRefreshTimer.current) clearTimeout(listRefreshTimer.current)
    listRefreshTimer.current = setTimeout(() => {
      listRefreshTimer.current = null
      void refreshConversations()
    }, 250)
  }, [userId, refreshConversations])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    activeUser.current = userId
    const receive = ({ new: message }: { new: ChatMessage }) => {
      if (cancelled || (message.sender_id !== userId && message.receiver_id !== userId)) return
      receiveThreadMessage.current?.(message)
      queueConversationRefresh()
    }
    // Both directions use one account channel. Listening only to the selected
    // project misses the first conversation and replies in other projects.
    const channel = supabase.channel(`chat-inbox-${userId}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${userId}` }, receive)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=eq.${userId}` }, receive)
      .subscribe(status => { if (!cancelled && status === 'SUBSCRIBED') queueConversationRefresh() })
    void refreshConversations()
    return () => {
      cancelled = true
      activeUser.current = null
      cancelListRequests()
      if (listRefreshTimer.current) clearTimeout(listRefreshTimer.current)
      listRefreshTimer.current = null
      void supabase.removeChannel(channel)
    }
  }, [userId, refreshConversations, queueConversationRefresh, cancelListRequests])

  // Open a conversation from ?project=X&user=Y (offer cards and notices), also
  // when a notice is clicked while the chat is already open.
  const paramProject = searchParams.get('project')
  const paramUser = searchParams.get('user')
  const offerQuestion = profile?.role === 'buyer' && paramProject && paramUser
    ? readOfferQuestion(navigationState, paramProject, paramUser) : undefined
  useEffect(() => {
    if (!userId || !paramProject || !paramUser || listState === 'loading') return
    let cancelled = false
    const key = conversationKey(paramProject, paramUser)
    void (async () => {
      setOpenError('')
      if (paramUser !== userId && !conversations.some(c => conversationKey(c.projectId, c.otherId) === key)) {
        try {
          const party = await loadChatParty(paramProject, paramUser)
          if (cancelled) return
          if (!party) {
            setOpenError('Du kan bara chatta med beställare och byråer som är kopplade till samma uppdrag.')
            setSearchParams({}, { replace: true, state: null })
            return
          }
          setDraftConversation({
            otherId: paramUser, otherName: party.otherName, projectId: paramProject, projectTitle: party.projectTitle,
            lastMessage: '', lastAt: new Date().toISOString(), lastFromMe: false, unread: 0,
          })
        } catch {
          if (!cancelled) setOpenError('Konversationen kunde inte öppnas. Försök igen.')
          return
        }
      }
      if (cancelled) return
      if (paramUser !== userId) {
        setActiveKey(key)
        if (offerQuestion) setDrafts(previous => previous[key] ? previous : { ...previous, [key]: offerQuestion })
      }
      // Consume the link and its suggested question together. A reload or a
      // return through browser history must not reinsert a dismissed draft.
      setSearchParams({}, { replace: true, state: null })
    })()
    return () => { cancelled = true }
    // Conversations are read for the lookup only; the URL drives this effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, paramProject, paramUser, listState, offerQuestion])

  // Load the open thread, mark it read and follow new messages in this thread only.
  // Messages count as read only while the page is visible, so a thread left
  // open in a background tab still triggers the e-mail.
  useEffect(() => {
    if (!activeConvo || !userId) return
    let cancelled = false
    let unseen = false
    const { projectId, otherId } = activeConvo
    const key = conversationKey(projectId, otherId)
    const isVisible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden'
    const markRead = async () => {
      if (!isVisible()) { unseen = true; return }
      unseen = false
      await markConversationRead(role, userId, projectId, otherId)
      if (!cancelled) setConversations(prev => prev.map(c => c.projectId === projectId && c.otherId === otherId ? { ...c, unread: 0 } : c))
    }
    setThread({ key, state: 'loading', messages: [] })
    void (async () => {
      try {
        const history = await loadThread(projectId, userId, otherId)
        if (cancelled) return
        setThread(current => current?.key === key
          ? { key, state: 'ready', messages: mergeMessages(history, current.messages) } : current)
        await markRead()
      } catch {
        if (!cancelled) setThread(current => current?.key === key ? { ...current, state: 'error' } : current)
      }
    })()

    const onVisibility = () => { if (unseen && isVisible()) void markRead() }
    document.addEventListener('visibilitychange', onVisibility)

    const receive = (message: ChatMessage) => {
      if (cancelled || !belongsToConversation(message, userId, otherId, projectId)) return
      setThread(current => current?.key === key ? { ...current, messages: mergeMessages(current.messages, [message]) } : current)
      if (message.receiver_id === userId) void markRead()
    }
    receiveThreadMessage.current = receive

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (receiveThreadMessage.current === receive) receiveThreadMessage.current = null
    }
  }, [activeConvo?.projectId, activeConvo?.otherId, userId, role]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const sendMessage = async () => {
    if (!activeConvo || !activeKey || !userId || sending) return
    const text = newMsg.trim()
    if (!text) return
    const key = activeKey
    setPendingSends(keys => new Set(keys).add(key))
    try {
      const saved = await sendChatMessage(activeConvo.projectId, userId, activeConvo.otherId, text)
      setThread(current => current?.key === key ? { ...current, messages: mergeMessages(current.messages, [saved]) } : current)
      setDrafts(prev => {
        const next = { ...prev }
        delete next[key]
        return next
      })
      // The draft stays until the refreshed list contains the conversation, so the thread never flickers closed.
      queueConversationRefresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Meddelandet kunde inte skickas. Försök igen.')
    } finally {
      setPendingSends(keys => {
        const next = new Set(keys)
        next.delete(key)
        return next
      })
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage() }
  }

  const listed = draftConversation && !conversations.some(c => conversationKey(c.projectId, c.otherId) === conversationKey(draftConversation.projectId, draftConversation.otherId))
    ? [draftConversation, ...conversations]
    : conversations
  const remaining = MAX_MESSAGE_LENGTH - newMsg.length
  const findProjectsLink = role === 'supplier' ? '/dashboard/supplier/offerter' : '/dashboard/buyer/uppdrag'

  return (
    <section className="workspace-page">
      <header className="workspace-header"><h1 className="workspace-title">Meddelanden</h1></header>
    <div className="workspace-chat">
      {/* Conversation list - hidden on mobile when a conversation is open */}
      <div className={cn('workspace-chat-sidebar w-full md:w-80 shrink-0 border-r flex flex-col', activeConvo ? 'hidden md:flex' : 'flex')}>
        <h2 className="workspace-chat-contact text-base font-semibold">Konversationer</h2>
        <div className="flex-1 overflow-y-auto">
          {openError && <p role="alert" className="m-3 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{openError}</p>}
          {listState === 'loading' ? (
            <p role="status" className="p-4 text-sm text-muted-foreground text-center">Hämtar konversationer…</p>
          ) : listState === 'error' ? (
            <div role="alert" className="p-4 text-sm text-center">
              <p>Konversationerna kunde inte hämtas.</p>
              <Button variant="outline" size="sm" className="mt-2" onClick={() => { setListState('loading'); void refreshConversations() }}>Försök igen</Button>
            </div>
          ) : listed.length === 0 ? (
            <div className="p-4 text-sm text-muted-foreground text-center">
              <p>Inga meddelanden ännu.</p>
              <p className="mt-1">Starta en konversation från {role === 'supplier' ? 'ett upplåst uppdrag eller en offert' : 'en offert på ditt uppdrag'}.</p>
              <Button asChild variant="outline" size="sm" className="mt-3"><Link to={findProjectsLink}>{role === 'supplier' ? 'Mina offerter' : 'Mina uppdrag'}</Link></Button>
            </div>
          ) : listed.map(c => {
            const key = conversationKey(c.projectId, c.otherId)
            return (
              <button
                key={key}
                onClick={() => setActiveKey(key)}
                aria-current={activeKey === key ? 'true' : undefined}
                className={cn('w-full text-left px-5 py-4 border-b hover:bg-background/60 transition-colors', activeKey === key ? 'bg-background' : '')}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className={cn('text-sm truncate', c.unread ? 'font-semibold' : 'font-medium')}>{c.otherName}</p>
                  {c.unread > 0 && <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{numWord(c.unread)} {c.unread === 1 ? 'ny' : 'nya'}</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{c.projectTitle}</p>
                {drafts[key] && key !== activeKey
                  ? <p className="mt-0.5 truncate text-xs"><span className="font-semibold">Utkast</span> · {drafts[key]}</p>
                  : c.lastMessage && <p className="text-xs text-muted-foreground truncate mt-0.5">{c.lastFromMe ? 'Du: ' : ''}{c.lastMessage}</p>}
              </button>
            )
          })}
        </div>
      </div>

      {/* Thread - full width on mobile when open */}
      <div className={cn('flex-1 flex flex-col min-w-0', activeConvo ? 'flex' : 'hidden md:flex')}>
        {!activeConvo ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">Välj en konversation</div>
        ) : (
          <>
            <div className="workspace-chat-contact flex items-center gap-3">
              <button aria-label="Tillbaka till konversationer" onClick={() => setActiveKey(null)} className="md:hidden grid h-11 w-11 shrink-0 place-items-center rounded-lg hover:bg-muted">
                <ArrowLeft className="h-5 w-5" />
              </button>
              <span className="workspace-chat-person" aria-hidden="true">{activeConvo.otherName.slice(0, 2).toUpperCase()}</span>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{activeConvo.otherName}</p>
                <p className="text-xs text-muted-foreground truncate">{activeConvo.projectTitle}</p>
              </div>
            </div>
            <div className="workspace-chat-thread flex-1 overflow-y-auto space-y-3" aria-live="polite">
              {threadState === 'loading' && <p role="status" className="text-sm text-muted-foreground">Hämtar meddelanden…</p>}
              {threadState === 'error' && <p role="alert" className="text-sm text-destructive">Meddelandena kunde inte hämtas. Ladda om sidan.</p>}
              {threadState === 'ready' && messages.length === 0 && (
                <p className="text-sm text-muted-foreground">Inga meddelanden ännu. Skriv det första – {activeConvo.otherName} får en notis.</p>
              )}
              {messages.map(m => (
                <div key={m.id} className={cn('max-w-[80%]', m.sender_id === userId ? 'ml-auto' : '')}>
                  <div className={cn('workspace-chat-message whitespace-pre-wrap break-words', m.sender_id === userId && 'workspace-chat-message--me')}>
                    {m.content}
                  </div>
                  <p className={cn('text-xs text-muted-foreground mt-1', m.sender_id === userId ? 'text-right' : '')}>{timeAgo(m.created_at)}</p>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="workspace-chat-compose">
              <div className="flex gap-2 items-end">
                <Textarea
                  value={newMsg}
                  onChange={e => {
                    const value = e.target.value.slice(0, MAX_MESSAGE_LENGTH)
                    if (activeKey) setDrafts(prev => ({ ...prev, [activeKey]: value }))
                  }}
                  onKeyDown={handleKeyDown}
                  aria-label="Ditt meddelande"
                  aria-describedby="chat-compose-hint"
                  placeholder="Skriv meddelande…"
                  rows={1}
                  className="rounded-[22px] min-h-[44px] max-h-40 resize-none"
                  disabled={sending}
                />
                <Button aria-label="Skicka meddelande" size="icon" onClick={() => void sendMessage()} disabled={sending || !newMsg.trim()} className="workspace-pill workspace-pill--lime !h-11 !w-11 !min-h-11 !p-0 shrink-0">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
              <p id="chat-compose-hint" className="sr-only md:not-sr-only md:mt-2 md:text-xs md:text-muted-foreground">Enter skickar · Skift + Enter ger en ny rad</p>
              {remaining < 500 && <p className="mt-1 text-xs text-muted-foreground" aria-live="polite">{numWord(remaining)} tecken kvar</p>}
            </div>
          </>
        )}
      </div>
    </div>
    </section>
  )
}

export default ChatPage
