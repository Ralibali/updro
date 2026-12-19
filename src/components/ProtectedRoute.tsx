import { Fragment } from 'react'
import { Navigate, useLocation } from '@/lib/router-compat'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types'
import { loginPathFor, ROLE_HOME } from '@/lib/authRedirect'
import AccountLoadState from './AccountLoadState'

interface ProtectedRouteProps {
  children: React.ReactNode
  role?: UserRole
}

const ProtectedRoute = ({ children, role }: ProtectedRouteProps) => {
  const { isAuthenticated, loading, profile, user } = useAuth()
  const location = useLocation()

  if (loading || (isAuthenticated && !profile)) return <AccountLoadState />

  if (!isAuthenticated) {
    // Keep the requested page (for example a link in a notification e-mail) so
    // login can continue there.
    return <Navigate to={loginPathFor(`${location.pathname}${location.search}${location.hash}`)} replace />
  }

  // Admin can access all protected routes
  if (role && profile && profile.role !== role && profile.role !== 'admin') {
    return <Navigate to={ROLE_HOME[profile.role]} replace />
  }

  return <Fragment key={user?.id + '/' + profile?.role}>{children}</Fragment>
}

export default ProtectedRoute
