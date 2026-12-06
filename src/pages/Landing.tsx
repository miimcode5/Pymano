import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Book,
  Brush,
  CheckCircle2,
  FileText,
  Film,
  Image as ImageIcon,
  Instagram,
  Lock,
  Monitor,
  Package,
  Palette,
  ShieldCheck,
  Sparkles,
  Type,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Brand, LogoMark } from '@/components/brand/Brand';
import { Aurora, Reveal, Stagger, StaggerItem, Tilt } from '@/components/motion';
import { Badge, Button } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { TEMPLATE_SEEDS } from '@/lib/constants';
import { faNum } from '@/lib/utils';

const ICONS: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  palette: Palette,
  type: Type,
  package: Package,
  image: ImageIcon,
  book: Book,
  instagram: Instagram,
  brush: Brush,
  film: Film,
  monitor: Monitor,
  'file-text': FileText,
};

const features = [
  {
    icon: FileText,
    title: 'قرارداد در شش گام',
    body: 'از انتخاب قالب تا پیش‌نمایش نهایی؛ همه‌چیز ساده، مرحله‌به‌مرحله و با ذخیره خودکار.',
  },
  {
    icon: ShieldCheck,
    title: 'احراز هویت واقعی',
    body: 'بارگذاری مدرک هویتی و ویدیوی شخصی با عبارت یک‌بارمصرف، سپس بررسی انسانی توسط کارشناس.',
  },
  {
    icon: Users,
    title: 'تأیید دوطرفه',
    body: 'هر دو طرف دقیقاً همان نسخه نهایی قرارداد را مستقل تأیید می‌کنند؛ نسخه پس از تأیید غیرقابل تغییر است.',
  },
  {
    icon: Lock,
    title: 'حریم خصوصی جدی',
    body: 'مدارک و ویدیوها در فضای خصوصی و با دسترسی کنترل‌شده ذخیره می‌شوند و هرگز عمومی نمی‌شوند.',
  },
];

const steps = [
  { n: '۰۱', title: 'ثبت‌نام و پروفایل', body: 'با ایمیل ثبت‌نام کنید و اطلاعات اولیه خود را کامل کنید.' },
  { n: '۰۲', title: 'ساخت قرارداد', body: 'قالب را انتخاب کنید و شش گام ساده را تکمیل کنید.' },
  { n: '۰۳', title: 'احراز هویت', body: 'مدرک و ویدیوی کوتاه خود را ارسال کنید تا کارشناس بررسی کند.' },
  { n: '۰۴', title: 'دعوت و امضا', body: 'طرف دوم را دعوت کنید؛ پس از تأیید هر دو، نسخه نهایی را دریافت کنید.' },
];

export default function Landing() {
  const { session } = useAuth();

  return (
    <div className="relative min-h-dvh">
      <Aurora />
      <header className="sticky top-0 z-40 border-b border-white/[0.05] bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between px-4">
          <Brand />
          <nav className="hidden items-center gap-7 text-[13px] text-ink-secondary md:flex">
            <a href="#features" className="transition hover:text-ink">امکانات</a>
            <a href="#templates" className="transition hover:text-ink">قالب‌ها</a>
            <a href="#how" className="transition hover:text-ink">چگونه کار می‌کند</a>
            <a href="#security" className="transition hover:text-ink">امنیت</a>
          </nav>
          <div className="flex items-center gap-2">
            {session ? (
              <Link to="/dashboard">
                <Button size="sm" leftIcon={<ArrowLeft className="size-4" />}>
                  ورود به پنل
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/auth" className="hidden text-[13px] text-ink-secondary transition hover:text-ink sm:block">
                  ورود
                </Link>
                <Link to="/auth?mode=register">
                  <Button size="sm">شروع رایگان</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="hero-glow absolute inset-0" />
        <div className="grid-lines absolute inset-0" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-14 md:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <Stagger className="relative z-10" amount={0.1}>
              <StaggerItem>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[11px] text-ink-secondary">
                  <LogoMark size={16} />
                  قرارداد حرفه‌ای، بدون کاغذبازی
                </div>
              </StaggerItem>
              <StaggerItem>
                <h1 className="font-display text-[32px] font-black leading-[1.35] text-ink md:text-[46px] md:leading-[1.3]">
                  قراردادت را حرفه‌ای بساز،
                  <br />
                  <span className="text-gradient">با احراز هویت واقعی امضا کن.</span>
                </h1>
              </StaggerItem>
              <StaggerItem>
                <p className="mt-5 max-w-xl text-[14px] leading-8 text-ink-secondary md:text-[15px]">
                  پیمانو مسیر ساخت قرارداد دوطرفه را ساده می‌کند: قالب آماده، شش گام روشن، احراز هویت انسانی،
                  تأیید نسخه یکسان توسط هر دو طرف و دریافت سند PDF و DOCX.
                </p>
              </StaggerItem>
              <StaggerItem>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link to={session ? '/contracts/new' : '/auth?mode=register'}>
                  <Button size="lg" leftIcon={<Sparkles className="size-[18px]" />}>
                    ساخت قرارداد
                  </Button>
                </Link>
                <a href="#templates">
                  <Button size="lg" variant="outline">
                    مشاهده قالب‌ها
                  </Button>
                </a>
              </div>
              </StaggerItem>

              <StaggerItem>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[11px] text-ink-muted">
                {['۶ گام ساده', 'خروجی PDF و DOCX', 'نسخه غیرقابل تغییر', 'پشتیبانی از فونت‌های لحظه و کلمه'].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5 text-ok" /> {t}
                  </span>
                ))}
              </div>
              </StaggerItem>
            </Stagger>

            {/* Document mockup */}
            <Tilt max={7} className="relative z-10 mx-auto w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 26, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full"
            >
              <div className="absolute -inset-6 rounded-[42px] bg-accent/10 blur-3xl" />
              <div className="relative overflow-hidden rounded-[28px] border border-white/[0.09] bg-card/90 p-5 shadow-2xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LogoMark size={22} />
                    <div>
                      <p className="font-display text-[13px] font-bold text-ink">قرارداد طراحی لوگو</p>
                      <p className="text-[10px] text-ink-muted">نسخه ۱ · پیش‌نویس</p>
                    </div>
                  </div>
                  <Badge tone="warning" dot>در حال بررسی</Badge>
                </div>

                <div className="my-4 h-px bg-white/[0.07]" />

                <div className="space-y-2.5">
                  {[
                    ['مبلغ قرارداد', '۴۵٫۰۰۰٫۰۰۰ تومان'],
                    ['مهلت تحویل', '۲۵ روز کاری'],
                    ['بازبینی‌ها', '۳ مرحله'],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                      <span className="text-[11px] text-ink-muted">{k}</span>
                      <span className="text-[11px] font-medium text-ink">{v}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-2xl border border-white/[0.07] bg-surface/60 p-3">
                  <p className="mb-2.5 text-[10px] text-ink-muted">مسیر تکمیل</p>
                  {[
                    { t: 'اطلاعات قرارداد', done: true },
                    { t: 'احراز هویت طرف اول', done: true },
                    { t: 'پیوستن طرف دوم', done: false },
                  ].map((s) => (
                    <div key={s.t} className="flex items-center gap-2 py-1">
                      <span className={`flex size-4 items-center justify-center rounded-full ${s.done ? 'bg-ok/20 text-ok' : 'border border-white/15 text-ink-muted'}`}>
                        {s.done ? <CheckCircle2 className="size-3" /> : <span className="size-1 rounded-full bg-current" />}
                      </span>
                      <span className={`text-[11px] ${s.done ? 'text-ink-secondary' : 'text-ink-muted'}`}>{s.t}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2 rounded-xl border border-accent/20 bg-accent/[0.07] px-3 py-2 text-[10px] text-accent-soft">
                  <ShieldCheck className="size-3.5" />
                  مدارک هویتی فقط برای کارشناس مجاز قابل مشاهده است.
                </div>
              </div>
            </motion.div>
            </Tilt>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16">
        <Reveal className="mb-10 max-w-2xl">
          <div>
          <p className="mb-2 text-2xs font-medium text-accent-soft">امکانات پیمانو</p>
          <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">هرچی برای یک قرارداد مطمئن لازم داری، در یک جا</h2>
          <p className="mt-3 text-[13px] leading-7 text-ink-secondary">
            بدون ابزارهای پراکنده، بدون فایل‌های گم‌شده. یک مسیر روشن از ایده تا سند نهایی.
          </p>
          </div>
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35, delay: i * 0.05 }}
              className="spotlight lift rounded-3xl border border-white/[0.07] bg-card/70 p-5 hover:border-white/[0.14] hover:bg-card"
            >
              <span className="mb-4 flex size-10 items-center justify-center rounded-2xl bg-accent/12 text-accent-soft">
                <f.icon className="size-5" />
              </span>
              <h3 className="font-display text-[15px] font-bold text-ink">{f.title}</h3>
              <p className="mt-2 text-[12px] leading-6 text-ink-muted">{f.body}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Templates */}
      <section id="templates" className="border-y border-white/[0.05] bg-surface/40 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-2xs font-medium text-accent-soft">قالب‌های آماده</p>
              <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">از کجا شروع می‌کنی؟</h2>
              <p className="mt-2 text-[13px] text-ink-secondary">قالب‌ها توسط مدیران پیمانو نگهداری و به‌روزرسانی می‌شوند.</p>
            </div>
            <Link to="/auth?mode=register" className="text-[13px] text-accent-soft transition hover:text-accent">
              همه قالب‌ها ←
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {TEMPLATE_SEEDS.slice(0, 9).map((tpl) => {
              const Icon = ICONS[tpl.icon] ?? FileText;
              return (
                <div
                  key={tpl.slug}
                  className="lift group flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-card/60 p-4 hover:border-accent/25 hover:bg-card"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-ink-secondary transition group-hover:bg-accent/12 group-hover:text-accent-soft">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-ink">{tpl.title}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-ink-muted">{tpl.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-10 max-w-2xl">
          <p className="mb-2 text-2xs font-medium text-accent-soft">مسیر کار</p>
          <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">چهار قدم تا قرارداد نهایی</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="relative rounded-3xl border border-white/[0.07] bg-card/60 p-5">
              <span className="font-display text-2xl font-black text-accent/30">{s.n}</span>
              <h3 className="mt-2 font-display text-[15px] font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-[12px] leading-6 text-ink-muted">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Security */}
      <section id="security" className="mx-auto max-w-6xl px-4 pb-16">
        <div className="overflow-hidden rounded-[34px] border border-white/[0.08] bg-gradient-to-l from-[#241a15] via-card to-surface p-7 md:p-10">
          <div className="grid items-center gap-8 md:grid-cols-[1.1fr_0.9fr]">
            <div>
              <Badge tone="accent" className="mb-4">امنیت و حریم خصوصی</Badge>
              <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">مدارک هویتی، خصوصی و کنترل‌شده</h2>
              <p className="mt-3 max-w-lg text-[13px] leading-7 text-ink-secondary">
                مدارک و ویدیوهای احراز هویت در فضای ذخیره‌سازی خصوصی نگهداری می‌شوند. دسترسی فقط پس از
                بررسی سطح دسترسی و به‌صورت لینک کوتاه‌مدت ممکن است. طرفین قرارداد هرگز به مدارک یکدیگر دسترسی ندارند.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {[
                  { icon: Lock, t: 'فایل‌های خصوصی' },
                  { icon: UserCheck, t: 'بررسی انسانی' },
                  { icon: ShieldCheck, t: 'سیاست‌های دسترسی سطر' },
                  { icon: FileText, t: 'نسخه غیرقابل تغییر' },
                ].map((i) => (
                  <div key={i.t} className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-black/20 px-3 py-2.5">
                    <i.icon className="size-4 text-accent-soft" />
                    <span className="text-[12px] text-ink-secondary">{i.t}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-3xl border border-white/[0.07] bg-black/25 p-5">
              <p className="mb-3 text-[11px] text-ink-muted">نمونه سیاست دسترسی</p>
              <pre dir="ltr" className="overflow-x-auto whitespace-pre-wrap text-left text-[10.5px] leading-6 text-ink-secondary">
{`create policy "own identity files"
on storage.objects for select
using (
  bucket_id = 'identity-documents'
  and (storage.foldername(name))[1] = auth.uid()::text
);`}
              </pre>
              <p className="mt-3 text-[10px] text-ink-muted">
                دسترسی کارشناسان احراز هویت براساس نقش بررسی می‌شود؛ کاربران هرگز نمی‌توانند نقش خود را تغییر دهند.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-4 pb-20 text-center">
        <LogoMark size={54} className="mx-auto mb-5" />
        <h2 className="font-display text-2xl font-bold text-ink md:text-3xl">امروز اولین قرارداد حرفه‌ای‌ات را بساز</h2>
        <p className="mx-auto mt-3 max-w-xl text-[13px] leading-7 text-ink-secondary">
          ثبت‌نام رایگان است. فقط برای نهایی‌سازی قرارداد، احراز هویت لازم می‌شود.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link to="/auth?mode=register">
            <Button size="lg">شروع کنید</Button>
          </Link>
          <Link to="/auth">
            <Button size="lg" variant="outline">ورود به حساب</Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-white/[0.06] bg-surface/30 py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 md:flex-row md:items-start md:justify-between">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-[11px] leading-6 text-ink-muted">
              پیمانو پلتفرم ساخت قرارداد آنلاین و احراز هویت است. این سرویس جایگزین مشاوره حقوقی تخصصی نیست و
              اعتبار حقوقی تأیید الکترونیکی باید در حوزه قضایی مربوط بررسی شود.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-[12px] text-ink-muted sm:grid-cols-3">
            <div className="space-y-2">
              <p className="mb-3 font-medium text-ink-secondary">محصول</p>
              <a href="#features" className="block transition hover:text-ink">امکانات</a>
              <a href="#templates" className="block transition hover:text-ink">قالب‌ها</a>
              <a href="#how" className="block transition hover:text-ink">مسیر کار</a>
            </div>
            <div className="space-y-2">
              <p className="mb-3 font-medium text-ink-secondary">حساب</p>
              <Link to="/auth" className="block transition hover:text-ink">ورود</Link>
              <Link to="/auth?mode=register" className="block transition hover:text-ink">ثبت‌نام</Link>
              <Link to="/auth?mode=recover" className="block transition hover:text-ink">بازیابی رمز</Link>
            </div>
            <div className="space-y-2">
              <p className="mb-3 font-medium text-ink-secondary">قوانین</p>
              <span className="block">حریم خصوصی</span>
              <span className="block">شرایط استفاده</span>
              <span className="block">نگهداری داده</span>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-6xl flex-col items-center justify-between gap-2 border-t border-white/[0.05] px-4 pt-5 text-[10px] text-ink-muted sm:flex-row">
          <span>© {faNum(new Date().getFullYear())} پیمانو — تمامی حقوق محفوظ است.</span>
          <span className="flex items-center gap-3"><span>ساخته‌شده برای قراردادهای فارسی</span><Link to="/admin/login" className="text-ink-muted/80 transition hover:text-accent-soft">ورود مدیران</Link></span>
        </div>
      </footer>
    </div>
  );
}
