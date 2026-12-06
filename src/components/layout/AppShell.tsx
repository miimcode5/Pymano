import { motion } from 'framer-motion';
import { FilePlus2, FolderOpen, Home, LogOut, ShieldCheck, User } from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Brand } from '@/components/brand/Brand';
import { Aurora, PageTransition, RouteProgress } from '@/components/motion';
import { PixelAvatar } from '@/components/ui/display';
import { VerificationStatusBadge } from '@/components/ui/display';
import { useAuth } from '@/context/AuthContext';
import { cn, faNum } from '@/lib/utils';
import { NotificationBell } from './NotificationPanel';

export const USER_NAV = [
  { to: '/dashboard', label: 'خانه', icon: Home },
  { to: '/contracts', label: 'قراردادهای من', icon: FolderOpen },
  { to: '/contracts/new', label: 'ساخت قرارداد', icon: FilePlus2 },
  { to: '/profile', label: 'پروفایل', icon: User },
];

function NavItem({ to, label, icon: Icon, onNavigate }: { to: string; label: string; icon: typeof Home; onNavigate?: () => void }) {
  return (
    <NavLink
      to={to}
      onClick={onNavigate}
      end={to === '/contracts'}
      className={({ isActive }) =>
        cn(
          'group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13px] transition-all duration-200',
          isActive ? 'bg-elevated text-ink shadow-soft' : 'text-ink-muted hover:bg-white/[0.04] hover:text-ink-secondary',
        )
      }
    >
      {({ isActive }) => (
        <>
          <Icon className={cn('size-[18px] shrink-0', isActive ? 'text-accent' : 'text-ink-muted group-hover:text-ink-secondary')} />
          <span className="font-medium">{label}</span>
          {isActive && <motion.span layoutId="nav-dot" className="mr-auto size-1.5 rounded-full bg-accent" />}
        </>
      )}
    </NavLink>
  );
}

export function AppShell() {
  const { profile, identity, verification, displayName, signOut, user } = useAuth();
  const location = useLocation();
  const verificationStatus = verification?.status ?? profile?.identity_status ?? 'not_started';
  const identityName = identity?.legal_first_name ? `${identity.legal_first_name} ${identity.legal_last_name}` : displayName;

  return (
    <div className="relative min-h-dvh">
      <Aurora />
      <RouteProgress />
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 right-0 z-30 hidden w-[264px] flex-col border-l border-white/[0.06] bg-surface/70 px-4 py-5 backdrop-blur-2xl lg:flex">
        <NavLink to="/dashboard" className="mb-7 inline-flex px-2">
          <Brand />
        </NavLink>

        <nav className="flex flex-col gap-1">
          {USER_NAV.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>

        <div className="mt-6 rounded-2xl border border-white/[0.07] bg-card/70 p-3.5">
          <div className="flex items-center justify-between">
            <p className="text-2xs text-ink-muted">وضعیت احراز هویت</p>
            <VerificationStatusBadge status={verificationStatus} />
          </div>
          <p className="mt-2 text-2xs leading-5 text-ink-secondary">
            {verificationStatus === 'approved'
              ? 'هویت شما تأیید شده و امکان دعوت طرف دوم فعال است.'
              : 'برای نهایی‌سازی قرارداد، احراز هویت لازم است.'}
          </p>
          <NavLink
            to="/verification"
            className="mt-3 inline-flex items-center gap-1.5 text-2xs font-medium text-accent-soft transition hover:text-accent"
          >
            <ShieldCheck className="size-3.5" />
            مشاهده فرآیند
          </NavLink>
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-2.5">
            <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'peymano'} config={profile?.avatar_config} size={38} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">{identityName}</p>
              <p className="truncate text-[10px] text-ink-muted" dir="ltr">
                {profile?.email ?? user?.email}
              </p>
            </div>
            <button
              onClick={signOut}
              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-white/5 hover:text-danger"
              aria-label="خروج از حساب"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/[0.06] bg-bg/85 px-4 backdrop-blur-xl lg:hidden">
        <Brand size="sm" />
        <div className="flex items-center gap-2">
          <NotificationBell />
          <NavLink to="/profile" aria-label="پروفایل">
            <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'peymano'} config={profile?.avatar_config} size={38} />
          </NavLink>
        </div>
      </header>

      {/* Desktop top bar */}
      <div className="hidden lg:flex lg:items-center lg:justify-between lg:pl-8 lg:pr-[296px] lg:pt-5">
        <div className="text-2xs text-ink-muted">
          {new Intl.DateTimeFormat('fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date())}
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
        </div>
      </div>

      <main className="relative z-10 mx-auto w-full max-w-[1180px] px-4 pb-28 pt-5 lg:pb-12 lg:pr-[296px] lg:pl-8 lg:pt-4">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>

      {/* Mobile bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.07] bg-surface/85 backdrop-blur-2xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 pt-1.5 safe-bottom">
          {USER_NAV.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || (to !== '/dashboard' && location.pathname.startsWith(to));
            const isCreate = to === '/contracts/new';
            return (
              <NavLink
                key={to}
                to={to}
                end={to === '/contracts'}
                className="flex flex-col items-center gap-1 py-1.5"
              >
                <span
                  className={cn(
                    'flex h-8 w-12 items-center justify-center rounded-xl transition-all',
                    isCreate
                      ? 'bg-gradient-to-l from-accent to-accent-soft text-[#1B0E07] shadow-glow'
                      : active
                        ? 'bg-accent/12 text-accent-soft'
                        : 'text-ink-muted',
                  )}
                >
                  <Icon className="size-[18px]" />
                </span>
                <span className={cn('text-[10px]', active || isCreate ? 'text-ink' : 'text-ink-muted')}>{label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export function AdminLink({ className }: { className?: string }) {
  return (
    <NavLink
      to="/admin"
      className={cn(
        'inline-flex items-center gap-2 rounded-xl border border-accent/25 bg-accent/[0.08] px-3 py-2 text-2xs font-medium text-accent-soft transition hover:bg-accent/[0.14]',
        className,
      )}
    >
      <ShieldCheck className="size-3.5" />
      پنل مدیریت
    </NavLink>
  );
}

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null;
  return <span className="rounded-md bg-accent px-1.5 text-[10px] font-bold text-[#1B0E07] num">{faNum(count)}</span>;
}
