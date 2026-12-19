import { Navigate } from '@/lib/router-compat'
import { useAuth } from '@/hooks/useAuth'
import { postLoginPath } from '@/lib/authRedirect'

/** ProtectedRoute waits for the account before this shared entry chooses its workspace. */
export default function DashboardRedirect() {
  const { profile } = useAuth()
  return <Navigate to={postLoginPath(profile?.role, null)} replace />
}
