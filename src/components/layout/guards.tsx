import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { EmptyState } from '@/components/ui/display';
import { Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';

export function FullPageLoader({ label = 'در حال بارگذاری پیمانو…' }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-bg">
      <Spinner className="size-6" />
      <p className="text-2xs text-ink-muted">{label}</p>
    </div>
  );
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader />;
  if (!session) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/auth?next=${encodeURIComponent(next)}`} replace />;
  }
  return <>{children}</>;
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { loading, session, isAdmin, adminRole } = useAuth();
  const location = useLocation();
  if (loading) return <FullPageLoader label="در حال بررسی دسترسی…" />;
  if (!session) {
    const next = `${location.pathname}${location.search}`;
    return <Navigate to={`/admin/login?next=${encodeURIComponent(next)}`} replace />;
  }
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24">
        <EmptyState
          icon={ShieldAlert}
          title="دسترسی غیرمجاز"
          description="این بخش تنها برای مدیران پیمانو در دسترس است. اگر نقش مدیریتی دارید، از دروازه مدیریت وارد شوید."
          action={
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-[13px] font-medium text-[#1A0F0A] transition hover:bg-accent-soft"
            >
              دروازه مدیریت
            </Link>
          }
        />
      </div>
    );
  }
  return <>{adminRole ? children : null}</>;
}

export function RequireGuest({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth();
  if (loading) return <FullPageLoader />;
  if (session) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
