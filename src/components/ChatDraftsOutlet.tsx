import { useState, type Dispatch, type SetStateAction } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

export interface ChatDrafts {
  drafts: Record<string, string>
  setDrafts: Dispatch<SetStateAction<Record<string, string>>>
  pendingSends: ReadonlySet<string>
  setPendingSends: Dispatch<SetStateAction<ReadonlySet<string>>>
}

function AccountDrafts() {
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [pendingSends, setPendingSends] = useState<ReadonlySet<string>>(new Set())
  return <Outlet context={{ drafts, setDrafts, pendingSends, setPendingSends } satisfies ChatDrafts} />
}

// Keep unsent text and in-flight sends while navigating between a project and
// chat. Switching accounts or leaving the workspace releases both from memory.
export default function ChatDraftsOutlet() {
  const { user } = useAuth()
  return <AccountDrafts key={user?.id ?? 'signed-out'} />
}
