import { ShieldAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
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
  if (loading) return <FullPageLoader label="در حال بررسی دسترسی…" />;
  if (!session) return <Navigate to="/auth?next=%2Fadmin" replace />;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24">
        <EmptyState
          icon={ShieldAlert}
          title="دسترسی غیرمجاز"
          description="این بخش تنها برای مدیران پیمانو در دسترس است. در صورت نیاز با پشتیبانی تماس بگیرید."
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
