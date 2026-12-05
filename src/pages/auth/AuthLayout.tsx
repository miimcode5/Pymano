import { ArrowRight, Check, ShieldCheck } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LogoLockup } from '../../components/Logo'
import { DemoBanner } from '../../components/Shell'

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  back = true,
}: {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  back?: boolean
}) {
  return (
    <div className="min-h-dvh bg-bg">
      <DemoBanner />
      <div className="grid min-h-[calc(100dvh-38px)] lg:grid-cols-[1fr_1.1fr]">
        {/* Brand panel */}
        <div className="relative hidden overflow-hidden border-l border-white/[0.06] bg-[#14110e] p-10 lg:flex lg:flex-col">
          <div className="pointer-events-none absolute inset-0 bg-brand-soft" />
          <Link to="/" className="relative">
            <LogoLockup size="lg" tagline="قرارداد و احراز هویت" />
          </Link>
          <div className="relative mt-auto">
            <h2 className="max-w-md font-display text-[30px] font-bold leading-[1.5]">
              قرارداد طراحی خود را با اطمینان از هویت طرفین نهایی کنید
            </h2>
            <ul className="mt-6 space-y-3">
              {[
                'قالب‌های تخصصی برای هر خدمت طراحی',
                'احراز هویت با مدرک و ویدیوی یکتا',
                'نسخه نهایی قفل‌شده با هش SHA-256',
                'خروجی PDF و DOCX با لوگو و تایپوگرافی رسمی',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] leading-7 text-ink-2">
                  <span className="mt-1 flex size-4 items-center justify-center rounded-full bg-ok/15">
                    <Check className="size-2.5 text-ok" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative mt-8 flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11.5px] text-muted">
            <ShieldCheck className="size-4 shrink-0 text-ok" />
            داده‌ها روی Supabase با سیاست‌های RLS نگهداری می‌شود؛ مدارک هویتی در فضای خصوصی است.
          </div>
        </div>

        {/* Form */}
        <div className="flex flex-col px-5 py-8 sm:px-10 lg:px-14">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <LogoLockup size="sm" />
            </Link>
            {back ? (
              <Link to="/" className="btn-ghost btn-sm text-[12px]">
                خانه
                <ArrowRight className="size-3.5" />
              </Link>
            ) : null}
          </div>
          <div className="mx-auto w-full max-w-[420px]">
            <h1 className="font-display text-2xl font-bold sm:text-[28px]">{title}</h1>
            {subtitle ? <p className="mt-2 text-[13px] leading-7 text-ink-2">{subtitle}</p> : null}
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </div>
      </div>
    </div>
  )
}
