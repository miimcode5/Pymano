import {
  Bell,
  FileText,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../lib/app'
import { BACKEND_MODE } from '../lib/config'
import { relative } from '../lib/format'
import { PixelAvatar } from './Avatar'
import { LogoLockup, LogoMark } from './Logo'
import { Badge, Button, cn, EmptyState } from './ui'

interface NavItem {
  to: string
  label: string
  icon: typeof Home
  end?: boolean
  admin?: boolean
}

const NAV: NavItem[] = [
  { to: '/dashboard', label: 'داشبورد', icon: Home, end: true },
  { to: '/contracts', label: 'قراردادها', icon: FileText },
  { to: '/contracts/new', label: 'قرارداد جدید', icon: PlusCircle },
  { to: '/verification', label: 'احراز هویت', icon: ShieldCheck },
  { to: '/notifications', label: 'اعلان‌ها', icon: Bell },
  { to: '/profile', label: 'پروفایل', icon: UserRound },
  { to: '/settings', label: 'تنظیمات', icon: Settings },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'نمای کلی', icon: LayoutDashboard, end: true },
  { to: '/admin/verifications', label: 'احراز هویت‌ها', icon: ShieldCheck },
  { to: '/admin/contracts', label: 'قراردادها', icon: FileText },
  { to: '/admin/templates', label: 'قالب‌ها', icon: FileText },
  { to: '/admin/users', label: 'کاربران', icon: Users },
  { to: '/admin/notifications', label: 'اعلان‌ها', icon: Bell },
  { to: '/admin/audit-logs', label: 'گزارش رویدادها', icon: FileText },
  { to: '/admin/permissions', label: 'دسترسی‌ها', icon: ShieldCheck },
]

function initials(name: string) {
  const p = name.trim().split(/\s+/)
  return (p[0]?.[0] ?? 'پ') + (p[1]?.[0] ?? '')
}

export function DemoBanner() {
  if (BACKEND_MODE !== 'demo') return null
  return (
    <div className="no-print border-b border-warn/20 bg-warn/[0.07] px-4 py-2 text-center text-[12px] text-[#FFDCA6]">
      حالت نمایشی: داده‌ها فقط در همین مرورگر ذخیره می‌شوند. برای اتصال به Supabase متغیرهای محیطی
      <span className="mx-1 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">VITE_SUPABASE_URL</span>و
      <span className="mx-1 rounded bg-black/30 px-1.5 py-0.5 font-mono text-[11px]">VITE_SUPABASE_ANON_KEY</span>
      را تنظیم کنید.
    </div>
  )
}

export function AppShell({ admin = false }: { admin?: boolean }) {
  const { user, notifications, unread, backend, setUser, toast } = useApp()
  const [open, setOpen] = useState(false)
  const [bellOpen, setBellOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setOpen(false)
    setBellOpen(false)
  }, [location.pathname])

  const nav = admin ? ADMIN_NAV : NAV
  const isAdmin = user?.profile.role && user.profile.role !== 'user'

  const signOut = async () => {
    await backend.signOut()
    setUser(null)
    toast('از حساب خارج شدید.', 'ok')
    navigate('/auth/login')
  }

  return (
    <div className="min-h-dvh bg-bg text-ink">
      <DemoBanner />
      <div className="flex">
        {/* Sidebar (desktop) */}
        <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-l border-white/[0.06] bg-[#141210] px-4 py-5 lg:flex">
          <Link to="/dashboard" className="mb-7 block px-1">
            <LogoLockup size="md" />
          </Link>
          <nav className="flex-1 space-y-1 overflow-y-auto">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors',
                    isActive ? 'bg-accent/10 text-ink ring-1 ring-inset ring-accent/25' : 'text-ink-2 hover:bg-white/[0.04] hover:text-ink',
                  )
                }
              >
                <item.icon className="size-4" />
                {item.label}
                {item.to === '/notifications' && unread > 0 ? (
                  <span className="mr-auto rounded-md bg-accent px-1.5 text-[10.5px] font-bold text-[#1a0d06]">{unread}</span>
                ) : null}
              </NavLink>
            ))}
            {isAdmin && !admin ? (
              <NavLink
                to="/admin"
                className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/[0.07] px-3 py-2.5 text-[13.5px] text-accent-2 hover:bg-white/[0.04]"
              >
                <ShieldCheck className="size-4" />
                پنل مدیریت
              </NavLink>
            ) : null}
            {admin ? (
              <NavLink to="/dashboard" className="mt-3 flex items-center gap-2.5 rounded-xl border border-white/[0.07] px-3 py-2.5 text-[13.5px] text-ink-2 hover:bg-white/[0.04]">
                <LayoutDashboard className="size-4" />
                بازگشت به داشبورد کاربری
              </NavLink>
            ) : null}
          </nav>

          <div className="mt-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
            <div className="flex items-center gap-2.5">
              <PixelAvatar seed={user?.profile.avatar_seed ?? 'peymano'} size={38} />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{user?.profile.full_name || 'کاربر پیمانو'}</p>
                <p className="truncate text-[11px] text-muted">{user?.profile.email}</p>
              </div>
            </div>
            <button onClick={signOut} className="btn-ghost btn-sm mt-2.5 w-full justify-start text-[12.5px]">
              <LogOut className="size-3.5" /> خروج از حساب
            </button>
          </div>
        </aside>

        {/* Content */}
        <div className="min-w-0 flex-1">
          <header className="no-print sticky top-0 z-30 border-b border-white/[0.06] bg-[#100f0e]/90 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
              <button className="rounded-xl p-2 text-ink-2 hover:bg-white/5 lg:hidden" onClick={() => setOpen(true)} aria-label="منو">
                <Menu className="size-5" />
              </button>
              <Link to="/dashboard" className="lg:hidden">
                <LogoMark className="h-7" />
              </Link>
              <div className="hidden items-center gap-2 text-[12.5px] text-muted lg:flex">
                <span>{admin ? 'پنل مدیریت' : 'فضای کاربری'}</span>
                <span className="text-white/20">/</span>
                <span className="text-ink-2">{nav.find((n) => n.to === location.pathname)?.label ?? 'پیمانو'}</span>
              </div>
              <div className="mr-auto flex items-center gap-2">
                {BACKEND_MODE === 'demo' ? (
                  <Badge tone="warn" className="hidden sm:inline-flex">
                    حالت نمایشی
                  </Badge>
                ) : null}
                <div className="relative">
                  <button
                    onClick={() => setBellOpen((v) => !v)}
                    className="relative rounded-xl p-2 text-ink-2 hover:bg-white/5 hover:text-ink"
                    aria-label="اعلان‌ها"
                  >
                    <Bell className="size-[18px]" />
                    {unread > 0 ? (
                      <span className="absolute -left-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-[#1a0d06]">
                        {unread}
                      </span>
                    ) : null}
                  </button>
                  {bellOpen ? (
                    <div className="absolute left-0 top-12 z-40 w-[330px] overflow-hidden rounded-2xl border border-white/10 bg-[#1b1815] shadow-soft">
                      <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                        <span className="text-[13px] font-medium">اعلان‌ها</span>
                        <Link to="/notifications" className="text-[11.5px] text-accent">
                          همه
                        </Link>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="px-4 py-6 text-center text-[12.5px] text-muted">اعلانی وجود ندارد.</p>
                      ) : (
                        <ul className="max-h-[300px] divide-y divide-white/[0.05] overflow-y-auto">
                          {notifications.slice(0, 6).map((n) => (
                            <li key={n.id}>
                              <Link to={n.related_path ?? '/notifications'} className="block px-4 py-3 hover:bg-white/[0.03]">
                                <p className="text-[12.5px] font-medium text-ink">{n.title}</p>
                                <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-5 text-muted">{n.body}</p>
                                <p className="mt-1 text-[10.5px] text-muted/70">{relative(n.created_at)}</p>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </div>
                <Link to="/profile" className="hidden sm:block">
                  <PixelAvatar seed={user?.profile.avatar_seed ?? 'peymano'} size={34} />
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1180px] px-4 py-6 pb-24 sm:px-6 lg:pb-10">
            <Outlet />
          </main>
        </div>
      </div>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[80%] max-w-[320px] border-l border-white/10 bg-[#141210] p-4">
            <div className="mb-6 flex items-center justify-between">
              <LogoLockup size="sm" />
              <button onClick={() => setOpen(false)} className="rounded-xl p-2 text-ink-2 hover:bg-white/5" aria-label="بستن">
                <X className="size-4" />
              </button>
            </div>
            <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-white/[0.07] p-3">
              <PixelAvatar seed={user?.profile.avatar_seed ?? 'peymano'} size={36} />
              <div className="min-w-0">
                <p className="truncate text-[13px]">{user?.profile.full_name}</p>
                <p className="truncate text-[11px] text-muted">{user?.profile.email}</p>
              </div>
            </div>
            <nav className="space-y-1">
              {nav.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px]',
                      isActive ? 'bg-accent/10 text-ink' : 'text-ink-2',
                    )
                  }
                >
                  <item.icon className="size-4" />
                  {item.label}
                </NavLink>
              ))}
              {isAdmin && !admin ? (
                <NavLink to="/admin" className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13.5px] text-accent-2">
                  <ShieldCheck className="size-4" /> پنل مدیریت
                </NavLink>
              ) : null}
            </nav>
            <Button variant="secondary" className="mt-4 w-full" onClick={signOut} icon={LogOut}>
              خروج
            </Button>
          </div>
        </div>
      ) : null}

      {/* Mobile bottom bar */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-white/[0.07] bg-[#12100e]/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
          {[
            { to: '/dashboard', label: 'خانه', icon: Home },
            { to: '/contracts', label: 'قراردادها', icon: FileText },
            { to: '/contracts/new', label: 'جدید', icon: PlusCircle },
            { to: '/verification', label: 'احراز', icon: ShieldCheck },
            { to: '/notifications', label: 'اعلان', icon: Bell },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn('flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 text-[10.5px]', isActive ? 'text-accent' : 'text-muted')
              }
            >
              <item.icon className="size-[18px]" />
              {item.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

export function UserInitials({ name }: { name: string }) {
  return (
    <span className="flex size-9 items-center justify-center rounded-xl bg-white/[0.06] text-[12px] font-bold text-ink-2">{initials(name)}</span>
  )
}

export function NotificationsEmpty() {
  return <EmptyState icon={Bell} title="اعلانی وجود ندارد" description="با پیشرفت قراردادها و فرایند احراز هویت، اعلان‌ها اینجا نمایش داده می‌شوند." />
}
