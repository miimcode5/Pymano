import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useApp } from '../lib/app'
import { Spinner } from './ui'

export function RequireAuth({ adminOnly = false }: { adminOnly?: boolean }) {
  const { user, loading } = useApp()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label="در حال بارگذاری پیمانو…" />
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/auth/login" state={{ from: location.pathname }} replace />
  }
  if (adminOnly && user.profile.role === 'user') {
    return <Navigate to="/dashboard" replace />
  }
  return <Outlet />
}

export function RedirectIfAuthed({ children }: { children: JSX.Element }) {
  const { user, loading } = useApp()
  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Spinner label="در حال بارگذاری پیمانو…" />
      </div>
    )
  }
  if (user) return <Navigate to="/dashboard" replace />
  return children
}
