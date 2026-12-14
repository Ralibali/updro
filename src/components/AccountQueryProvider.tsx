import { useEffect, useMemo, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'

export default function AccountQueryProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth()
  const accountId = user?.id
  const role = profile?.role
  // Changing accounts or roles must replace the client even when two private queries have the same key.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const client = useMemo(() => new QueryClient(), [accountId, role])
  useEffect(() => () => client.clear(), [client])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
