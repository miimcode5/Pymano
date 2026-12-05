import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Backend } from './backend'
import { DemoBackend } from './demoBackend'
import { BACKEND_MODE } from './config'
import { SupabaseBackend } from './supabaseBackend'
import type { Notification, SessionUser } from './types'

const backend: Backend = BACKEND_MODE === 'supabase' ? new SupabaseBackend() : new DemoBackend()

type Toast = { id: string; message: string; tone: 'ok' | 'error' | 'info' }

interface AppState {
  backend: Backend
  user: SessionUser | null
  loading: boolean
  notifications: Notification[]
  unread: number
  toasts: Toast[]
  refresh: () => Promise<void>
  refreshNotifications: () => Promise<void>
  setUser: (u: SessionUser | null) => void
  toast: (message: string, tone?: Toast['tone']) => void
  dismissToast: (id: string) => void
}

const AppContext = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null)
  const [loading, setLoading] = useState(true)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [toasts, setToasts] = useState<Toast[]>([])
  const timers = useRef<number[]>([])

  const toast = useCallback((message: string, tone: Toast['tone'] = 'info') => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, message, tone }])
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
    timers.current.push(timer)
  }, [])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refresh = useCallback(async () => {
    try {
      const current = await backend.currentUser()
      setUser(current)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshNotifications = useCallback(async () => {
    try {
      const rows = await backend.notifications()
      setNotifications(rows)
    } catch {
      setNotifications([])
    }
  }, [])

  useEffect(() => {
    void refresh()
    const pending = timers.current
    return () => {
      pending.forEach((t) => window.clearTimeout(t))
    }
  }, [refresh])

  useEffect(() => {
    if (!user) {
      setNotifications([])
      return
    }
    void refreshNotifications()
    const interval = window.setInterval(() => void refreshNotifications(), 15000)
    return () => window.clearInterval(interval)
  }, [user, refreshNotifications])

  const value = useMemo<AppState>(
    () => ({
      backend,
      user,
      loading,
      notifications,
      unread: notifications.filter((n) => !n.read_at).length,
      toasts,
      refresh,
      refreshNotifications,
      setUser,
      toast,
      dismissToast,
    }),
    [user, loading, notifications, toasts, refresh, refreshNotifications, toast, dismissToast],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
