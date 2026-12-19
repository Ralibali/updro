import { createContext, useContext, useState, type Dispatch, type SetStateAction } from 'react'
import { Outlet } from '@/lib/router-compat'
import { useAuth } from '@/hooks/useAuth'

export interface ChatDrafts {
  drafts: Record<string, string>
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>
  pendingSends: ReadonlySet<string>
  setPendingSends: Dispatch<SetStateAction<ReadonlySet<string>>>
}

export const ChatDraftsContext = createContext<ChatDrafts | null>(null)

/** Replaces React Router's useOutletContext for pages below the workspace layouts. */
export function useChatDrafts(): ChatDrafts {
  const drafts = useContext(ChatDraftsContext)
  if (!drafts) throw new Error('useChatDrafts must be used below ChatDraftsOutlet')
  return drafts
}

function AccountDrafts() {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [pendingSends, setPendingSends] = useState<ReadonlySet<string>>(new Set())
  return (
    <ChatDraftsContext.Provider value={{ drafts, setDrafts, pendingSends, setPendingSends } satisfies ChatDrafts}>
      <Outlet />
    </ChatDraftsContext.Provider>
  )
}

// Keep unsent text and in-flight sends while navigating between a project and
// chat. Switching accounts or leaving the workspace releases both from memory.
export default function ChatDraftsOutlet() {
  const { user } = useAuth()
  return <AccountDrafts key={user?.id ?? 'signed-out'} />
}
