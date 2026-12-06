import { BarChart3, BellRing, FileSignature, LogOut, Settings2, ShieldCheck, Users } from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { Brand } from '@/components/brand/Brand';
import { Aurora, PageTransition, RouteProgress } from '@/components/motion';
import { PixelAvatar } from '@/components/ui/display';
import { Badge } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { ADMIN_ROLE_LABELS } from '@/lib/constants';
import { cn, faNum } from '@/lib/utils';
import { NotificationBell } from './NotificationPanel';

export const ADMIN_NAV = [
  { to: '/admin', label: 'نمای کلی', icon: BarChart3, end: true },
  { to: '/admin/verifications', label: 'احراز هویت', icon: ShieldCheck },
  { to: '/admin/contracts', label: 'قراردادها', icon: FileSignature },
  { to: '/admin/users', label: 'کاربران و قالب‌ها', icon: Users },
  { to: '/admin/notifications', label: 'اعلان‌ها در روبیکا', icon: BellRing },
  { to: '/admin/settings', label: 'تنظیمات و گزارش‌ها', icon: Settings2 },
];

export function AdminShell() {
  const { profile, user, adminRole, displayName, signOut } = useAuth();

  return (
    <div className="relative min-h-dvh">
      <Aurora />
      <RouteProgress />
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-[272px] flex-col border-l border-white/[0.06] bg-surface/70 px-4 py-5 backdrop-blur-2xl lg:flex">
        <div className="mb-6 flex items-center justify-between px-2">
          <Brand />
        </div>
        <div className="mb-6 flex items-center justify-between rounded-2xl border border-accent/20 bg-accent/[0.06] px-3 py-2">
          <span className="text-2xs font-medium text-accent-soft">پنل مدیریت</span>
          <Badge tone="accent">{adminRole ? ADMIN_ROLE_LABELS[adminRole] : 'مدیر'}</Badge>
        </div>

        <nav className="flex flex-col gap-1">
          {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] transition-all',
                  isActive ? 'bg-elevated text-ink shadow-soft' : 'text-ink-muted hover:bg-white/[0.04] hover:text-ink-secondary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon className={cn('size-[18px]', isActive ? 'text-accent' : 'text-ink-muted')} />
                  <span className="font-medium">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-2 pt-4">
          <NavLink
            to="/dashboard"
            className="flex items-center gap-2 rounded-xl border border-white/[0.07] px-3 py-2 text-2xs text-ink-secondary transition hover:border-white/15 hover:text-ink"
          >
            بازگشت به پنل کاربری
          </NavLink>
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-2.5">
            <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'admin'} config={profile?.avatar_config} size={36} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">{displayName}</p>
              <p className="truncate text-[10px] text-ink-muted" dir="ltr">
                {profile?.email ?? user?.email}
              </p>
            </div>
            <button onClick={signOut} className="rounded-lg p-1.5 text-ink-muted transition hover:bg-white/5 hover:text-danger" aria-label="خروج">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-bg/80 px-4 py-3 backdrop-blur-2xl lg:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brand size="sm" showWordmark={false} />
            <div>
              <p className="text-[13px] font-bold text-ink">پنل مدیریت</p>
              <p className="text-[10px] text-ink-muted">{adminRole ? ADMIN_ROLE_LABELS[adminRole] : 'مدیر'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
            <NavLink to="/dashboard" className="rounded-xl border border-white/10 px-2.5 py-1.5 text-[10px] text-ink-secondary">
              پنل کاربری
            </NavLink>
          </div>
        </div>
        <nav className="-mx-1 mt-2 flex gap-1 overflow-x-auto no-scrollbar">
          {ADMIN_NAV.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-2xs',
                  isActive ? 'bg-accent/12 text-accent-soft' : 'text-ink-muted',
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </header>

      <div className="hidden lg:flex lg:items-center lg:justify-between lg:pl-8 lg:pr-[304px] lg:pt-5">
        <p className="text-2xs text-ink-muted">
          {new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
        </p>
        <NotificationBell />
      </div>

      <main className="relative z-10 mx-auto w-full max-w-[1320px] px-4 pb-24 pt-4 lg:pb-12 lg:pr-[304px] lg:pl-8">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex justify-around border-t border-white/[0.07] bg-surface/95 pt-1.5 backdrop-blur-xl safe-bottom lg:hidden">
        {ADMIN_NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="flex flex-col items-center gap-1 px-2 py-1.5">
            {({ isActive }) => (
              <>
                <Icon className={cn('size-[17px]', isActive ? 'text-accent' : 'text-ink-muted')} />
                <span className={cn('text-[9px]', isActive ? 'text-ink' : 'text-ink-muted')}>{label.split(' ')[0]}</span>
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <span className="sr-only">{faNum(0)}</span>
    </div>
  );
}
