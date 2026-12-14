import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes, useLocation, type MemoryRouterProps } from 'react-router-dom'
import ChatDraftsOutlet from '@/components/ChatDraftsOutlet'
import OfferQuestionLink from '@/components/buyer/OfferQuestionLink'
import ChatPage from './ChatPage'
import type { ChatMessage } from '@/lib/chat'
import { offerClarificationState } from '@/lib/offerClarification'

type MessageBinding = { filter: string; receive: (payload: { new: ChatMessage }) => void }
type TestChannel = { bindings: MessageBinding[]; active: boolean }

const mocks = vi.hoisted(() => ({
  conversations: vi.fn(), party: vi.fn(), thread: vi.fn(), markRead: vi.fn(), send: vi.fn(), error: vi.fn(),
  userId: 'buyer', role: 'buyer', channels: [] as TestChannel[], removed: vi.fn(),
}))
vi.mock('@/hooks/useAuth', () => ({ useAuth: () => ({ user: mocks.userId ? { id: mocks.userId } : null, profile: { role: mocks.role } }) }))
vi.mock('@/integrations/supabase/client', () => {
  return { supabase: {
    channel: () => {
      const channel = {
        bindings: [] as MessageBinding[], active: true,
        on: (_event: string, options: { filter: string }, receive: MessageBinding['receive']) => {
          channel.bindings.push({ filter: options.filter, receive })
          return channel
        },
        subscribe: () => channel,
      }
      mocks.channels.push(channel)
      return channel
    },
    removeChannel: (channel: TestChannel) => { channel.active = false; mocks.removed(channel) },
  } }
})
vi.mock('sonner', () => ({ toast: { error: mocks.error, success: vi.fn() } }))
vi.mock('@/lib/chat', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/chat')>()),
  loadConversations: mocks.conversations, loadChatParty: mocks.party, loadThread: mocks.thread,
  markConversationRead: mocks.markRead, sendChatMessage: mocks.send,
}))

const conversation = (otherId: string, otherName: string, unread: number) => ({
  otherId, otherName, projectId: 'p1', projectTitle: 'Ny webbplats', lastMessage: 'Hej!', lastAt: '2026-10-31T10:00:00Z', lastFromMe: false, unread,
})

beforeEach(() => {
  vi.clearAllMocks()
  mocks.userId = 'buyer'
  mocks.role = 'buyer'
  mocks.channels = []
  Element.prototype.scrollIntoView = vi.fn()
  mocks.conversations.mockResolvedValue([conversation('agency-a', 'Acme Webb', 2), conversation('agency-b', 'Byrå Två', 0)])
  mocks.thread.mockResolvedValue([{ id: 'm1', project_id: 'p1', sender_id: 'agency-a', receiver_id: 'buyer', content: 'Har ni en deadline?', is_read: false, created_at: '2026-10-31T10:00:00Z' }])
  mocks.markRead.mockResolvedValue(undefined)
})
afterEach(() => { cleanup(); vi.useRealTimers() })

function receiveMessage(message: ChatMessage) {
  for (const channel of mocks.channels.filter(item => item.active)) {
    for (const binding of channel.bindings) {
      const [column, value] = binding.filter.split('=eq.')
      if (message[column as 'sender_id' | 'receiver_id'] === value) binding.receive({ new: message })
    }
  }
}

const flushInbox = () => act(async () => { await vi.advanceTimersByTimeAsync(250) })

function ChatNavigation() {
  const { search, state } = useLocation()
  return <>
    <output data-testid="offer-navigation">{JSON.stringify({ search, state })}</output>
    <Link to="/dashboard/buyer/uppdrag/p1">Visa uppdraget</Link>
  </>
}

function ChatWorkspace({ initialEntries }: Pick<MemoryRouterProps, 'initialEntries'>) {
  return <MemoryRouter initialEntries={initialEntries}><Routes>
    <Route path="/dashboard/:role" element={<ChatDraftsOutlet />}>
      <Route path="chatt" element={<><ChatNavigation /><ChatPage /></>} />
      <Route path="uppdrag/:id" element={<OfferQuestionLink projectId="p1" supplierId="agency-a" agencyName="Acme Webb" topic="price" />} />
    </Route>
  </Routes></MemoryRouter>
}

const renderAt = (url = '/dashboard/buyer/chatt') => render(<ChatWorkspace initialEntries={[url]} />)

describe('chat', () => {
  it('names each agency so a buyer can tell several conversations apart', async () => {
    renderAt()
    expect(await screen.findByText('Acme Webb')).toBeInTheDocument()
    expect(screen.getByText('Byrå Två')).toBeInTheDocument()
    expect(screen.getByText('två nya')).toBeInTheDocument()
  })

  it('opens a conversation, marks it read and sends with Enter', async () => {
    mocks.send.mockResolvedValue({ id: 'm2', project_id: 'p1', sender_id: 'buyer', receiver_id: 'agency-a', content: 'Ja, i december.', is_read: false, created_at: '2026-10-31T10:05:00Z' })
    renderAt()
    fireEvent.click(await screen.findByText('Acme Webb'))
    expect(await screen.findByText('Har ni en deadline?')).toBeInTheDocument()
    await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith('buyer', 'buyer', 'p1', 'agency-a'))
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'Ja, i december.' } })
    fireEvent.keyDown(screen.getByLabelText('Ditt meddelande'), { key: 'Enter' })
    expect(await screen.findByText('Ja, i december.')).toBeInTheDocument()
    expect(mocks.send).toHaveBeenCalledWith('p1', 'buyer', 'agency-a', 'Ja, i december.')
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('')
  })

  it('waits until the page is visible before marking messages read', async () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    renderAt()
    fireEvent.click(await screen.findByText('Acme Webb'))
    expect(await screen.findByText('Har ni en deadline?')).toBeInTheDocument()
    expect(mocks.markRead).not.toHaveBeenCalled()
    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    await waitFor(() => expect(mocks.markRead).toHaveBeenCalledWith('buyer', 'buyer', 'p1', 'agency-a'))
    visibility.mockRestore()
  })

  it('keeps the text and explains when a message cannot be sent', async () => {
    mocks.send.mockRejectedValue(new Error('Meddelandet kunde inte skickas. Försök igen.'))
    renderAt()
    fireEvent.click(await screen.findByText('Acme Webb'))
    await screen.findByText('Har ni en deadline?')
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'Viktig fråga' } })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka meddelande' }))
    await waitFor(() => expect(mocks.error).toHaveBeenCalledWith('Meddelandet kunde inte skickas. Försök igen.'))
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('Viktig fråga')
  })

  it('keeps separate drafts for two agencies on the same project', async () => {
    renderAt()
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'Fråga till Acme' } })
    fireEvent.click(screen.getByRole('button', { name: /Byrå Två/ }))
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('')
    expect(screen.getByRole('button', { name: /Acme Webb/ })).toHaveTextContent('Utkast · Fråga till Acme')
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'En annan fråga' } })
    fireEvent.click(screen.getByRole('button', { name: 'Tillbaka till konversationer' }))
    fireEvent.click(screen.getByRole('button', { name: /Acme Webb/ }))
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('Fråga till Acme')
    expect(mocks.send).not.toHaveBeenCalled()
    await screen.findByText('Har ni en deadline?')
  })

  it('a delayed send clears only its own draft and never appears in the other thread', async () => {
    mocks.thread.mockResolvedValue([])
    const reply = { id: 'saved', project_id: 'p1', sender_id: 'buyer', receiver_id: 'agency-a',
      content: 'Svar till Acme', is_read: false, created_at: '2026-10-31T10:05:00Z' }
    let finish!: (message: typeof reply) => void
    mocks.send.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    renderAt()
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: reply.content } })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka meddelande' }))
    fireEvent.click(screen.getByRole('button', { name: /Byrå Två/ }))
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'En annan budget' } })
    await act(async () => finish(reply))
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('En annan budget')
    expect(screen.queryByText(reply.content)).not.toBeInTheDocument()
    expect(mocks.send).toHaveBeenCalledWith('p1', 'buyer', 'agency-a', reply.content)
    fireEvent.click(screen.getByRole('button', { name: /Acme Webb/ }))
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('')
    await screen.findByText(/Skriv det första – Acme Webb/)
  })

  it('starts a new conversation from an offer card with the agency name', async () => {
    mocks.conversations.mockResolvedValue([])
    mocks.thread.mockResolvedValue([])
    mocks.party.mockResolvedValue({ otherName: 'Ny Byrå AB', projectTitle: 'Ny webbplats' })
    renderAt('/dashboard/buyer/chatt?project=p1&user=agency-c')
    expect(await screen.findAllByText('Ny Byrå AB')).not.toHaveLength(0)
    expect(await screen.findByText(/Skriv det första – Ny Byrå AB får en notis/)).toBeInTheDocument()
  })

  it.each([
    ['price', /kostar totalt/], ['scope', /leveranser ingår/], ['timeline', /när räknar ni med att kunna leverera/],
  ] as const)('opens an editable %s question for a new agency without sending it', async (topic, text) => {
    mocks.conversations.mockResolvedValue([])
    mocks.thread.mockResolvedValue([])
    mocks.party.mockResolvedValue({ otherName: 'Acme Webb', projectTitle: 'Ny webbplats' })
    render(<ChatWorkspace initialEntries={[{
      pathname: '/dashboard/buyer/chatt', search: '?project=p1&user=agency-a',
      state: offerClarificationState('p1', 'agency-a', topic),
    }]} />)

    const input = await screen.findByRole('textbox', { name: 'Ditt meddelande' })
    expect((input as HTMLTextAreaElement).value).toMatch(text)
    expect(mocks.send).not.toHaveBeenCalled()
    await waitFor(() => expect(screen.getByTestId('offer-navigation')).toHaveTextContent('{"search":"","state":null}'))
    const edited = 'Kan vi gå igenom offerten på tisdag?'
    fireEvent.change(input, { target: { value: edited } })
    mocks.send.mockResolvedValue({ id: 'reply', project_id: 'p1', sender_id: 'buyer', receiver_id: 'agency-a', content: edited, created_at: '2026-10-31T10:02:00Z' })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka meddelande' }))
    await waitFor(() => expect(mocks.send).toHaveBeenCalledWith('p1', 'buyer', 'agency-a', edited))
    expect(mocks.send).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(input).toHaveValue(''))
  })

  it('keeps an unsent draft across a visit to the offer and a fresh mount of the chat', async () => {
    renderAt()
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    const input = screen.getByRole('textbox', { name: 'Ditt meddelande' })
    fireEvent.change(input, { target: { value: 'Mitt påbörjade meddelande' } })
    fireEvent.click(screen.getByRole('link', { name: 'Visa uppdraget' }))
    expect(input).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: /Fråga om totalkostnad/ }))
    expect(await screen.findByRole('textbox')).toHaveValue('Mitt påbörjade meddelande')
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('discards private drafts on sign-out and starts with the selected question in another account', async () => {
    const workspace = () => <ChatWorkspace initialEntries={['/dashboard/buyer/chatt']} />
    const view = render(workspace())
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Vår privata budget' } })
    fireEvent.click(screen.getByRole('link', { name: 'Visa uppdraget' }))
    mocks.userId = ''
    view.rerender(workspace())
    mocks.userId = 'another-buyer'
    view.rerender(workspace())
    fireEvent.click(screen.getByRole('link', { name: /Fråga om totalkostnad/ }))
    const input = await screen.findByRole('textbox')
    expect((input as HTMLTextAreaElement).value).toMatch(/kostar totalt/)

    mocks.userId = 'buyer'
    view.rerender(workspace())
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('keeps an in-flight send locked across the same project-to-chat round trip', async () => {
    let finish!: (message: ChatMessage) => void
    mocks.send.mockImplementation(() => new Promise(resolve => { finish = resolve }))
    renderAt()
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    const content = 'Kan ni precisera priset?'
    fireEvent.change(screen.getByRole('textbox'), { target: { value: content } })
    fireEvent.click(screen.getByRole('button', { name: 'Skicka meddelande' }))
    fireEvent.click(screen.getByRole('link', { name: 'Visa uppdraget' }))
    fireEvent.click(screen.getByRole('link', { name: /Fråga om totalkostnad/ }))
    const input = await screen.findByRole('textbox')
    expect(input).toHaveValue(content)
    expect(input).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Skicka meddelande' })).toBeDisabled()
    await act(async () => finish({ id: 'saved', project_id: 'p1', sender_id: 'buyer', receiver_id: 'agency-a',
      content, is_read: false, created_at: '2026-10-31T10:05:00Z' }))
    expect(input).toHaveValue('')
    expect(input).toBeEnabled()
    expect(mocks.send).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['buyer', offerClarificationState('other-project', 'agency-a', 'scope')],
    ['buyer', offerClarificationState('p1', 'agency-b', 'scope')],
    ['buyer', { offerClarification: { projectId: 'p1', supplierId: 'agency-a', topic: 'constructor' } }],
    ['supplier', offerClarificationState('p1', 'agency-a', 'scope')],
  ] as const)('ignores a mismatched or unknown offer question in the %s chat', async (role, state) => {
    mocks.role = role
    render(<ChatWorkspace initialEntries={[{
      pathname: `/dashboard/${role}/chatt`, search: '?project=p1&user=agency-a', state,
    }]} />)
    expect(await screen.findByRole('textbox', { name: 'Ditt meddelande' })).toHaveValue('')
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it('refuses to open a conversation with someone outside the project', async () => {
    mocks.conversations.mockResolvedValue([])
    mocks.party.mockResolvedValue(null)
    render(<ChatWorkspace initialEntries={[{
      pathname: '/dashboard/buyer/chatt', search: '?project=p1&user=stranger',
      state: offerClarificationState('p1', 'stranger', 'price'),
    }]} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Du kan bara chatta med beställare och byråer som är kopplade till samma uppdrag.')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(mocks.send).not.toHaveBeenCalled()
  })

  it.each(['buyer', 'supplier'])('shows a first incoming conversation to the %s and lets that party reply', async role => {
    mocks.role = role
    mocks.userId = role === 'buyer' ? 'buyer' : 'agency-a'
    const other = role === 'buyer' ? 'agency-a' : 'buyer'
    const name = role === 'buyer' ? 'Acme Webb' : 'Beställaren Anna'
    mocks.conversations.mockResolvedValue([])
    renderAt(`/dashboard/${role}/chatt`)
    expect(await screen.findByText('Inga meddelanden ännu.')).toBeInTheDocument()
    vi.useFakeTimers()
    const incoming = { id: 'new-question', project_id: 'p1', sender_id: other, receiver_id: mocks.userId,
      content: 'Kan vi stämma av offerten?', is_read: false, created_at: '2026-10-31T10:01:00Z' }
    mocks.conversations.mockResolvedValue([{ ...conversation(other, name, 1), lastMessage: incoming.content }])
    mocks.thread.mockResolvedValue([incoming])
    act(() => receiveMessage(incoming))
    await flushInbox()
    expect(screen.getByRole('button', { name: new RegExp(name) })).toHaveTextContent('en ny')
    expect(screen.queryByText('Inga meddelanden ännu.')).not.toBeInTheDocument()
    expect(mocks.channels.filter(channel => channel.active)).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }))
    await act(async () => {})
    const reply = { ...incoming, id: 'new-reply', sender_id: mocks.userId, receiver_id: other, content: 'Ja, det passar bra.' }
    mocks.send.mockResolvedValue(reply)
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: reply.content } })
    fireEvent.keyDown(screen.getByLabelText('Ditt meddelande'), { key: 'Enter' })
    await act(async () => {})
    expect(mocks.send).toHaveBeenCalledWith('p1', mocks.userId, other, reply.content)
    expect(screen.getByText(reply.content)).toBeInTheDocument()
    act(() => receiveMessage(reply))
    expect(screen.getAllByText(reply.content)).toHaveLength(1)
  })

  it('coalesces a burst from another thread without changing the open thread or its draft', async () => {
    renderAt()
    fireEvent.click(await screen.findByRole('button', { name: /Acme Webb/ }))
    await screen.findByText('Har ni en deadline?')
    fireEvent.change(screen.getByLabelText('Ditt meddelande'), { target: { value: 'Mitt pågående svar' } })
    const before = mocks.conversations.mock.calls.length
    mocks.conversations.mockResolvedValue([
      conversation('agency-a', 'Acme Webb', 0),
      { ...conversation('agency-b', 'Byrå Två', 3), lastMessage: 'Sista frågan från andra byrån' },
    ])
    vi.useFakeTimers()
    act(() => {
      for (let index = 0; index < 3; index++) receiveMessage({ id: `other-${index}`, project_id: 'p1', sender_id: 'agency-b', receiver_id: 'buyer',
        content: index === 2 ? 'Sista frågan från andra byrån' : `Fråga ${index}`, is_read: false, created_at: '2026-10-31T10:06:00Z' })
    })
    expect(screen.queryByText('Sista frågan från andra byrån')).not.toBeInTheDocument()
    await flushInbox()
    expect(mocks.conversations).toHaveBeenCalledTimes(before + 1)
    expect(screen.getByRole('button', { name: /Byrå Två/ })).toHaveTextContent('tre nya')
    expect(screen.getAllByText('Sista frågan från andra byrån')).toHaveLength(1)
    expect(screen.getByLabelText('Ditt meddelande')).toHaveValue('Mitt pågående svar')
    expect(screen.getByText('Har ni en deadline?')).toBeInTheDocument()
  })

  it('ignores a stale inbox response and cancels queued refreshes on leaving the chat', async () => {
    const view = renderAt()
    await screen.findByText('Acme Webb')
    let finish!: (value: ReturnType<typeof conversation>[]) => void
    mocks.conversations.mockReturnValueOnce(new Promise(resolve => { finish = resolve }))
      .mockResolvedValue([conversation('agency-a', 'Acme Webb', 0), conversation('agency-c', 'Nyaste byrån', 1)])
    const incoming = { id: 'first', project_id: 'p1', sender_id: 'agency-c', receiver_id: 'buyer', content: 'Hej', is_read: false, created_at: '2026-10-31T10:10:00Z' }
    vi.useFakeTimers()
    act(() => receiveMessage(incoming))
    await flushInbox()
    act(() => receiveMessage({ ...incoming, id: 'second' }))
    await flushInbox()
    expect(screen.getByText('Nyaste byrån')).toBeInTheDocument()
    await act(async () => finish([conversation('agency-a', 'Acme Webb', 0)]))
    expect(screen.getByText('Nyaste byrån')).toBeInTheDocument()
    act(() => receiveMessage({ ...incoming, id: 'queued' }))
    const reads = mocks.conversations.mock.calls.length
    view.unmount()
    await flushInbox()
    expect(mocks.conversations).toHaveBeenCalledTimes(reads)
    expect(mocks.removed).toHaveBeenCalledTimes(1)
  })
})
