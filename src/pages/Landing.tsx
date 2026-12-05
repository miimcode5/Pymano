import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Brush,
  Check,
  ChevronLeft,
  Clapperboard,
  Download,
  FileCheck2,
  FileText,
  Fingerprint,
  Image as ImageIcon,
  Instagram,
  Lock,
  Menu,
  MessageSquare,
  Monitor,
  Package,
  Palette,
  PenTool,
  Search,
  ShieldCheck,
  Sparkles,
  Type,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { LogoLockup, LogoMark } from '../components/Logo'
import { Badge, Button, cn } from '../components/ui'
import { useApp } from '../lib/app'
import { CONTRACT_TEMPLATES } from '../lib/templates'
import { toFa } from '../lib/format'

const ICONS: Record<string, typeof FileText> = {
  PenTool,
  Palette,
  Type,
  Package,
  Image: ImageIcon,
  BookOpen,
  Instagram,
  Brush,
  Clapperboard,
  Monitor,
  FileText,
}

const STEPS = [
  {
    title: 'نوع قرارداد را انتخاب کنید',
    body: 'از میان قالب‌های حرفه‌ای طراحی لوگو، هویت بصری، فونت، بسته‌بندی، وب‌سایت و… یا قرارداد دلخواه.',
    icon: Sparkles,
  },
  {
    title: 'جزئیات پروژه را کامل کنید',
    body: 'اطلاعات پروژه، شرایط مالی و بندهای حقوقی را در چند مرحله ساده تکمیل کنید؛ پیشرفت خودکار ذخیره می‌شود.',
    icon: FileText,
  },
  {
    title: 'هویت طرفین را احراز کنید',
    body: 'بارگذاری مدارک شناسایی و ویدیوی خواندن عبارت یکتا؛ بررسی نهایی توسط کارشناس انسانی پیمانو.',
    icon: Fingerprint,
  },
  {
    title: 'تأیید نهایی و دریافت سند',
    body: 'هر دو طرف همان نسخه را تأیید می‌کنند؛ نسخه نهایی با هش SHA-256 قفل و به‌صورت PDF و DOCX قابل دانلود است.',
    icon: FileCheck2,
  },
]

const FEATURES = [
  {
    title: 'احراز هویت دو مرحله‌ای',
    body: 'مدارک شناسایی + ویدیوی خواندن عبارت یکتا در فضای خصوصی و رمزنگاری‌شده.',
    icon: ShieldCheck,
  },
  {
    title: 'بررسی توسط کارشناس انسانی',
    body: 'هیچ تشخیص خودکار یا تشخیص چهره‌ای انجام نمی‌شود؛ تصمیم نهایی با کارشناس پیمانو است.',
    icon: UserCheck,
  },
  {
    title: 'نسخه‌های تغییرناپذیر',
    body: 'هر نسخه امضاشده قفل می‌شود؛ تغییرات فقط با نسخه جدید و تأیید مجدد طرفین ممکن است.',
    icon: Lock,
  },
  {
    title: 'خروجی رسمی PDF و DOCX',
    body: 'سند نهایی با تایپوگرافی فارسی لحزه و کلمه، لوگوی پیمانو و اثر انگشت دیجیتال.',
    icon: Download,
  },
  {
    title: 'دعوت امن طرف دوم',
    body: 'لینک یک‌بارمصرف، محدود به ایمیل مقصد، دارای انقضا و امکان لغو توسط طرف اول.',
    icon: Users,
  },
  {
    title: 'اعلان‌های داخلی',
    body: 'همه رویدادهای مهم در سامانه اطلاع‌رسانی می‌شود؛ بدون وابستگی به پیام‌رسان خارجی.',
    icon: MessageSquare,
  },
]

const FAQ = [
  {
    q: 'آیا پیمانو امضای الکترونیکی قانونی ارائه می‌دهد؟',
    a: 'پیمانو رکورد تأیید الکترونیکی با اثر انگشت سند، زمان سرور و سابقه رخداد ثبت می‌کند. ارزش اثباتی این رکورد به حوزه قضایی و نوع قرارداد بستگی دارد و باید توسط مشاور حقوقی بررسی شود؛ پیمانو تضمین حقوقی ارائه نمی‌کند.',
  },
  {
    q: 'مدارک هویتی من چه کسی می‌بیند؟',
    a: 'فایل‌ها در فضای خصوصی Supabase Storage ذخیره می‌شوند و تنها کارشناس مجاز بررسی، از طریق لینک امضاشده کوتاه‌مدت به آن دسترسی دارد. طرف مقابل قرارداد هرگز به مدارک شما دسترسی ندارد.',
  },
  {
    q: 'اگر طرف دوم قرارداد را تأیید نکند چه می‌شود؟',
    a: 'قرارداد در وضعیت «در انتظار طرف دوم» یا «تأیید ناقص» باقی می‌ماند و نسخه نهایی صادر نمی‌شود. تأیید هر دو طرف شرط تکمیل قرارداد است.',
  },
]

export default function Landing() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [activeType, setActiveType] = useState(CONTRACT_TEMPLATES[0].slug)
  const [openFaq, setOpenFaq] = useState<number | null>(0)
  const navigate = useNavigate()
  const { user } = useApp()

  const active = useMemo(() => CONTRACT_TEMPLATES.find((t) => t.slug === activeType) ?? CONTRACT_TEMPLATES[0], [activeType])

  const start = (slug: string) => {
    navigate(user ? `/contracts/new?type=${slug}` : `/auth/register?next=${encodeURIComponent(`/contracts/new?type=${slug}`)}`)
  }

  return (
    <div className="min-h-dvh bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#100f0e]/88 backdrop-blur">
        <div className="container-x flex items-center gap-4 py-3.5">
          <Link to="/" aria-label="پیمانو">
            <LogoLockup size="md" />
          </Link>

          <nav className="mr-6 hidden items-center gap-1 lg:flex">
            {[
              { label: 'خانه', to: '#top' },
              { label: 'ساخت قرارداد', to: '#builder' },
              { label: 'قالب‌ها', to: '#templates' },
              { label: 'احراز هویت', to: '#verify' },
              { label: 'سوالات متداول', to: '#faq' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.to}
                className="rounded-xl px-3 py-2 text-[13px] text-ink-2 transition-colors hover:bg-white/[0.04] hover:text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="mr-auto flex items-center gap-2">
            <a
              href="#templates"
              aria-label="جستجوی قالب"
              className="hidden rounded-xl p-2 text-ink-2 hover:bg-white/5 hover:text-ink sm:block"
            >
              <Search className="size-[18px]" />
            </a>
            {user ? (
              <Link to="/dashboard">
                <Button size="sm" icon={ArrowLeft}>
                  داشبورد
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth/login" className="hidden text-[13px] text-ink-2 hover:text-ink sm:block">
                  ورود
                </Link>
                <Link to="/auth/register">
                  <Button size="sm">ثبت‌نام</Button>
                </Link>
              </>
            )}
            <button
              className="rounded-xl p-2 text-ink-2 hover:bg-white/5 lg:hidden"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="منو"
            >
              {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="border-t border-white/[0.06] px-4 py-3 lg:hidden">
            {['#builder:ساخت قرارداد', '#templates:قالب‌ها', '#verify:احراز هویت', '#faq:سوالات متداول'].map((item) => {
              const [to, label] = item.split(':')
              return (
                <a
                  key={to}
                  href={to}
                  onClick={() => setMenuOpen(false)}
                  className="block rounded-xl px-2 py-2.5 text-[13.5px] text-ink-2 hover:bg-white/5"
                >
                  {label}
                </a>
              )
            })}
          </div>
        ) : null}
      </header>

      {/* Hero */}
      <section id="top" className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-brand-soft" />
        <div className="pointer-events-none absolute -left-40 top-10 size-[420px] rounded-full bg-accent/[0.07] blur-3xl" />
        <div className="container-x relative py-12 sm:py-16 lg:py-20">
          <div className="grid items-start gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-fade-up">
              <span className="chip border-accent/25 bg-accent/[0.08] text-accent-2">
                <Sparkles className="size-3.5" />
                سامانه قرارداد طراحی و احراز هویت
              </span>
              <h1 className="mt-5 font-display text-[34px] font-extrabold leading-[1.25] sm:text-[44px] lg:text-[52px]">
                سازنده قرارداد طراحی
                <span className="mt-2 block bg-brand-line bg-clip-text text-transparent">حرفه‌ای، امن و قابل استناد</span>
              </h1>
              <p className="mt-5 max-w-xl text-[14.5px] leading-8 text-ink-2">
                در پیمانو قرارداد همکاری خود را در چند دقیقه بسازید، هویت طرفین را با مدرک و ویدیو احراز کنید و
                نسخه نهایی امضاشده را با خروجی PDF و DOCX دریافت کنید. بدون کاغذ، بدون رفت‌وآمد.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button icon={FileText} onClick={() => start(activeType)}>
                  ساخت قرارداد
                </Button>
                <a href="#how" className="btn-secondary">
                  مراحل کار
                  <ChevronLeft className="size-4" />
                </a>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-muted">
                {['امضای الکترونیکی با هش SHA-256', 'مدارک در فضای خصوصی', 'پشتیبانی کامل از راست‌به‌چپ'].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <Check className="size-3.5 text-ok" />
                    {t}
                  </span>
                ))}
              </div>
            </div>

            {/* Builder preview */}
            <div id="builder" className="animate-fade-up rounded-xl3 border border-white/[0.08] bg-[#17140f] p-4 shadow-soft sm:p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-ink-2">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-accent/15 text-accent">
                    <FileText className="size-4" />
                  </span>
                  انتخاب نوع قرارداد
                </div>
                <Badge tone="accent">{toFa(CONTRACT_TEMPLATES.length)} قالب</Badge>
              </div>

              <div className="max-h-[320px] space-y-1.5 overflow-y-auto pl-1">
                {CONTRACT_TEMPLATES.map((t) => {
                  const Icon = ICONS[t.icon] ?? FileText
                  const isActive = t.slug === activeType
                  return (
                    <button
                      key={t.slug}
                      onClick={() => setActiveType(t.slug)}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl border px-3 py-3 text-right transition-all',
                        isActive
                          ? 'border-accent/45 bg-accent/[0.09]'
                          : 'border-white/[0.05] bg-white/[0.015] hover:border-white/[0.15] hover:bg-white/[0.04]',
                      )}
                    >
                      <span
                        className={cn(
                          'flex size-9 shrink-0 items-center justify-center rounded-xl border',
                          isActive ? 'border-accent/40 bg-accent/15 text-accent' : 'border-white/10 text-ink-2',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">{t.title}</span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-muted">{t.category}</span>
                      </span>
                      <ChevronLeft className={cn('size-4 shrink-0', isActive ? 'text-accent' : 'text-white/20')} />
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
                <p className="text-[12px] leading-6 text-ink-2">{active.description}</p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted">پیشرفت خودکار ذخیره می‌شود</span>
                  <Button size="sm" onClick={() => start(activeType)}>
                    شروع ساخت
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="border-b border-white/[0.06] py-14 sm:py-18">
        <div className="container-x">
          <div className="mb-9 max-w-2xl">
            <p className="text-[12.5px] font-medium tracking-wide text-accent">فرایند پیمانو</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-[30px]">از انتخاب قالب تا سند نهایی، در چهار گام</h2>
            <p className="mt-3 text-[13.5px] leading-8 text-ink-2">
              هر گام به رکورد واقعی در سامانه متصل است؛ هیچ مرحله‌ای به‌صورت نمایشی رد نمی‌شود.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <div key={step.title} className="card group relative overflow-hidden p-5">
                <span className="absolute -left-3 -top-4 font-display text-[64px] font-black text-white/[0.03]">{toFa(i + 1)}</span>
                <span className="flex size-11 items-center justify-center rounded-2xl border border-accent/25 bg-accent/10 text-accent">
                  <step.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold">{step.title}</h3>
                <p className="mt-2 text-[12.5px] leading-7 text-ink-2">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-b border-white/[0.06] py-14 sm:py-18">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr]">
            <div>
              <p className="text-[12.5px] font-medium tracking-wide text-accent">چرا پیمانو</p>
              <h2 className="mt-2 text-2xl font-bold sm:text-[30px]">زیرساخت جدی برای قراردادهای خلاقانه</h2>
              <p className="mt-3 text-[13.5px] leading-8 text-ink-2">
                پیمانو یک فرم ساده نیست؛ یک جریان کاری کامل با احراز هویت، بررسی انسانی، نسخه‌بندی و
                اثر انگشت دیجیتال سند است. تمام داده‌ها روی Supabase با سیاست‌های دسترسی سطح‌ردیف نگهداری می‌شود.
              </p>
              <div className="mt-6 flex flex-wrap gap-2">
                <Badge tone="ok">
                  <BadgeCheck className="size-3.5" /> RLS فعال
                </Badge>
                <Badge>
                  <Lock className="size-3.5" /> فضای خصوصی مدارک
                </Badge>
                <Badge tone="accent">
                  <Video className="size-3.5" /> ویدیوی احراز هویت
                </Badge>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-white/[0.07] bg-[#191613] p-4">
                  <f.icon className="size-5 text-accent" />
                  <h3 className="mt-3 text-[14px] font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-7 text-ink-2">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Templates */}
      <section id="templates" className="border-b border-white/[0.06] py-14 sm:py-18">
        <div className="container-x">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-[12.5px] font-medium tracking-wide text-accent">قالب‌های آماده</p>
              <h2 className="mt-2 text-2xl font-bold sm:text-[30px]">برای هر خدمت طراحی، یک قرارداد اختصاصی</h2>
            </div>
            <Badge tone="neutral">مدیریت قالب‌ها در پنل مدیریت</Badge>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CONTRACT_TEMPLATES.map((t) => {
              const Icon = ICONS[t.icon] ?? FileText
              return (
                <button
                  key={t.slug}
                  onClick={() => start(t.slug)}
                  className="group flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-[#191613] p-4 text-right transition-all hover:-translate-y-0.5 hover:border-accent/30 hover:bg-[#1d1915]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-accent">
                    <Icon className="size-[18px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13.5px] font-bold text-ink">{t.title}</span>
                      <ChevronLeft className="size-4 shrink-0 text-white/[0.15] transition-colors group-hover:text-accent" />
                    </span>
                    <span className="mt-1 block text-[12px] leading-6 text-ink-2">{t.description}</span>
                    <span className="mt-2 inline-block rounded-md bg-white/[0.05] px-2 py-0.5 text-[10.5px] text-muted">{t.category}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Verification */}
      <section id="verify" className="border-b border-white/[0.06] py-14 sm:py-18">
        <div className="container-x grid items-center gap-8 lg:grid-cols-2">
          <div className="rounded-xl3 border border-white/[0.08] bg-[#17140f] p-5">
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
              <span className="text-[12.5px] text-ink-2">درخواست احراز هویت</span>
              <Badge tone="pending">در حال بررسی</Badge>
            </div>
            <div className="mt-4 space-y-3">
              {[
                { icon: Fingerprint, title: 'بارگذاری مدرک شناسایی', note: 'تصویر پشت و روی کارت ملی یا پاسپورت' },
                { icon: Video, title: 'ضبط ویدیوی خواندن عبارت', note: 'عبارت یکتا و دارای انقضا برای هر درخواست' },
                { icon: ShieldCheck, title: 'بررسی کارشناس پیمانو', note: 'تصمیم انسانی: تأیید، رد یا ارسال مجدد' },
              ].map((row) => (
                <div key={row.title} className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-accent/10 text-accent">
                    <row.icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium">{row.title}</p>
                    <p className="text-[11.5px] text-muted">{row.note}</p>
                  </div>
                  <Check className="size-4 text-ok" />
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-2xl border border-white/[0.06] bg-black/30 p-3 text-[11.5px] leading-6 text-muted">
              مدارک هویتی هرگز برای طرف مقابل قرارداد نمایش داده نمی‌شود و پیمانو تشخیص چهره خودکار انجام نمی‌دهد.
            </div>
          </div>

          <div>
            <p className="text-[12.5px] font-medium tracking-wide text-accent">احراز هویت واقعی</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-[30px]">اطمینان برای هر دو طرف قرارداد</h2>
            <p className="mt-3 text-[13.5px] leading-8 text-ink-2">
              پیش از باز شدن مرحله تأیید نهایی، هویت هر دو طرف توسط کارشناس انسانی بررسی می‌شود. عبارت چالش
              برای هر درخواست یکتا ساخته می‌شود، منقضی می‌شود و قابل استفاده مجدد نیست.
            </p>
            <ul className="mt-5 space-y-2.5">
              {[
                'رضایت آگاهانه پیش از ارسال مدارک اخذ می‌شود',
                'لینک مشاهده مدارک کوتاه‌مدت و پس از مجوز سروری صادر می‌شود',
                'تاریخچه کامل تصمیم‌ها با شناسه کارشناس ثبت می‌شود',
                'در صورت رد، دلیل به کاربر نمایش داده و مسیر ارسال مجدد باز می‌شود',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-[13px] leading-7 text-ink-2">
                  <Check className="mt-1.5 size-4 shrink-0 text-ok" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Stats band */}
      <section className="border-b border-white/[0.06] bg-[#141210] py-10">
        <div className="container-x grid grid-cols-2 gap-6 sm:grid-cols-4">
          {[
            { value: '۱۱', label: 'قالب قرارداد تخصصی' },
            { value: '۲', label: 'مرحله احراز هویت' },
            { value: 'SHA-256', label: 'اثر انگشت هر نسخه' },
            { value: '۱۰۰٪', label: 'رابط فارسی و راست‌به‌چپ' },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="font-display text-xl font-extrabold text-ink sm:text-2xl">{s.value}</p>
              <p className="mt-1 text-[11.5px] text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-b border-white/[0.06] py-14 sm:py-18">
        <div className="container-x max-w-3xl">
          <h2 className="text-2xl font-bold sm:text-[30px]">سوالات متداول</h2>
          <div className="mt-6 divide-y divide-white/[0.07] overflow-hidden rounded-xl2 border border-white/[0.07] bg-[#191613]">
            {FAQ.map((item, i) => (
              <div key={item.q}>
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-right"
                >
                  <span className="text-[13.5px] font-medium text-ink">{item.q}</span>
                  <ChevronLeft className={cn('size-4 shrink-0 text-muted transition-transform', openFaq === i && '-rotate-90')} />
                </button>
                {openFaq === i ? (
                  <p className="px-5 pb-4 text-[12.5px] leading-8 text-ink-2">{item.a}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-14">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-xl3 border border-accent/20 bg-[#1c1511] p-8 sm:p-12">
            <div className="pointer-events-none absolute inset-0 bg-brand-soft" />
            <div className="relative flex flex-wrap items-center justify-between gap-6">
              <div>
                <h2 className="max-w-xl text-2xl font-bold leading-relaxed sm:text-[30px]">
                  امروز اولین قرارداد حرفه‌ای خود را در پیمانو بسازید
                </h2>
                <p className="mt-2 text-[13px] text-ink-2">ثبت‌نام رایگان است؛ پرداخت فقط هنگام نیاز به خدمات اضافه.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => start(CONTRACT_TEMPLATES[0].slug)} icon={FileText}>
                  شروع ساخت قرارداد
                </Button>
                <Link to="/auth/login" className="btn-secondary">
                  ورود به حساب
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#0d0c0b] pt-12">
        <div className="container-x grid gap-8 pb-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <LogoLockup size="md" tagline="قرارداد و احراز هویت" />
            <p className="mt-4 max-w-xs text-[12px] leading-7 text-muted">
              پیمانو سامانه ساخت قرارداد، احراز هویت طرفین و صدور نسخه نهایی سند برای فعالان حوزه طراحی و خلاقیت است.
            </p>
            <div className="mt-4 flex gap-2">
              {[MessageSquare, Users, ShieldCheck].map((Icon, i) => (
                <span key={i} className="flex size-8 items-center justify-center rounded-lg border border-white/10 text-muted">
                  <Icon className="size-3.5" />
                </span>
              ))}
            </div>
          </div>
          {[
            { title: 'محصول', links: ['ساخت قرارداد', 'قالب‌های قرارداد', 'احراز هویت', 'امضای الکترونیکی'] },
            { title: 'پشتیبانی', links: ['سوالات متداول', 'راهنمای استفاده', 'قوانین و مقررات', 'حریم خصوصی'] },
            { title: 'پیمانو', links: ['درباره ما', 'تماس با ما', 'فرصت‌های شغلی', 'وبلاگ'] },
          ].map((col) => (
            <div key={col.title}>
              <p className="text-[12.5px] font-bold text-ink">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.links.map((l) => (
                  <li key={l}>
                    <span className="cursor-default text-[12px] text-muted transition-colors hover:text-ink-2">{l}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-white/[0.06] py-5">
          <div className="container-x flex flex-wrap items-center justify-between gap-3 text-[11.5px] text-muted">
            <span>© {toFa(new Date().getFullYear())} پیمانو. تمام حقوق محفوظ است.</span>
            <span className="flex items-center gap-1.5">
              <LogoMark className="h-4 opacity-60" /> طراحی‌شده با تایپوگرافی لحزه و کلمه
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
