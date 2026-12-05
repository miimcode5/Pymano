import { Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand } from '@/components/brand/Brand';
import { Button } from '@/components/ui/primitives';

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
          <Link to="/">
            <Brand size="sm" />
          </Link>
        </div>
      </header>
      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <span className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-white/[0.08] bg-white/[0.03]">
          <Compass className="size-6 text-ink-muted" />
        </span>
        <h1 className="font-display text-xl font-bold text-ink">این صفحه پیدا نشد</h1>
        <p className="mt-2 max-w-sm text-[13px] leading-6 text-ink-muted">
          آدرس وارد شده معتبر نیست یا صفحه جابه‌جا شده است.
        </p>
        <div className="mt-6 flex gap-2">
          <Link to="/dashboard">
            <Button>پنل کاربری</Button>
          </Link>
          <Link to="/">
            <Button variant="outline">صفحه اصلی</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
