import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Fingerprint,
  Headphones,
  KeyRound,
  Lock,
  Mail,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { LogoMark } from '@/components/brand/Brand';
import { Callout, useToast } from '@/components/ui/feedback';
import { CopyButton } from '@/components/ui/display';
import { Badge, Button, Card, Field, Input, Separator } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { adminExists, adminPhoneLogin } from '@/lib/api';
import { requestOtp, verifyOtp } from '@/lib/sms';
import { ADMIN_ROLE_LABELS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { normalizePhone } from '@/lib/utils';

/** Roles that can open the console, with the pitch shown on the gate. */
const GATE_ROLES = [
  {
    icon: ShieldCheck,
    title: 'مدیر ارشد',
    body: 'دسترسی کامل، تعیین نقش مدیران دیگر و تنظیمات امنیتی پلتفرم.',
  },
  {
    icon: ScanFace,
    title: 'بازبین احراز هویت',
    body: 'بررسی مدارک و ویدیوی عبارت تصادفی، تأیید، رد یا درخواست ارسال مجدد.',
  },
  {
    icon: Headphones,
    title: 'مدیر پشتیبانی',
    body: 'مشاهده قراردادها، کاربران و گزارش‌های حسابرسی برای پاسخ‌گویی به کاربران.',
  },
];

const BOOTSTRAP_SQL = `insert into public.admin_roles (user_id, role)
select id, 'super_admin' from auth.users
where email = 'ایمیل-شما@example.com'
on conflict (user_id) do update set role = excluded.role;`;

export default function AdminLogin() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { push } = useToast();
  const { loading, isAdmin, adminRole, session, signIn, signOut } = useAuth();

  const [mode, setMode] = useState<'email' | 'phone'>('phone');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noAdminYet, setNoAdminYet] = useState(false);
  // SMS one-time-code login (Kavenegar): no password needed at all.
  const [codeMode, setCodeMode] = useState(false);
  const [otpStage, setOtpStage] = useState<'request' | 'verify'>('request');
  const [otpCode, setOtpCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [blockedAccount, setBlockedAccount] = useState<string | null>(null);

  const requestedNext = params.get('next');
  // Only allow in-app admin destinations — never an absolute/external URL.
  const next = requestedNext && requestedNext.startsWith('/admin') ? requestedNext : null;

  useEffect(() => {
    let alive = true;
    adminExists()
      .then((exists) => alive && setNoAdminYet(!exists))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const landingFor = (role: string | null | undefined) =>
    next ?? (role === 'verification_reviewer' ? '/admin/verifications' : '/admin');

  useEffect(() => {
    if (!loading && isAdmin) navigate(landingFor(adminRole), { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isAdmin, adminRole, navigate]);

  const completeSignIn = useCallback(
    async (loginEmail: string) => {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user.id;
      if (!uid) throw new Error('ورود ناموفق بود. دوباره تلاش کنید.');

      const { data: roleRow, error: roleError } = await supabase
        .from('admin_roles')
        .select('role')
        .eq('user_id', uid)
        .maybeSingle();
      if (roleError) throw new Error(roleError.message);

      if (!roleRow) {
        setBlockedAccount(loginEmail);
        setError('این حساب وارد شد ولی هیچ نقش مدیریتی ندارد. برای ورود به اتاق فرمان باید نقش داشته باشید.');
        await signOut();
        return;
      }

      push({
        kind: 'success',
        title: 'دسترسی تأیید شد',
        description: `خوش آمدید — ${ADMIN_ROLE_LABELS[roleRow.role as keyof typeof ADMIN_ROLE_LABELS] ?? 'مدیر پیمانو'}`,
      });
      navigate(landingFor(roleRow.role as string), { replace: true });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signOut, navigate, push],
  );

  const sendCode = useCallback(async () => {
    setError(null);
    setOtpBusy(true);
    try {
      const normalized = normalizePhone(phone);
      if (!normalized) throw new Error('شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷');
      const res = await requestOtp(normalized, 'admin_login');
      setOtpStage('verify');
      setOtpCode('');
      push({
        kind: 'success',
        title: 'کد پیامکی ارسال شد',
        description: res.sent
          ? 'کد ۶ رقمی را وارد کنید؛ ۵ دقیقه اعتبار دارد.'
          : 'اگر این شماره برای یک مدیر ثبت شده باشد، کد دریافت می‌کنید.',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال کد ناموفق بود.');
    } finally {
      setOtpBusy(false);
    }
  }, [phone, push]);

  const submitCode = useCallback(async () => {
    setError(null);
    setOtpBusy(true);
    try {
      const normalized = normalizePhone(phone);
      if (!normalized) throw new Error('شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷');
      if (!/^[0-9]{6}$/.test(otpCode.trim())) throw new Error('کد ۶ رقمی را کامل وارد کنید.');

      const res = await verifyOtp(normalized, 'admin_login', otpCode.trim());
      if (!res.token_hash) throw new Error('ورود خودکار انجام نشد. یک‌بار با رمز عبور وارد شوید.');

      const { error: sessionError } = await supabase.auth.verifyOtp({
        type: 'magiclink',
        token_hash: res.token_hash,
      });
      if (sessionError) throw new Error('ورود خودکار انجام نشد. یک‌بار با رمز عبور وارد شوید.');

      await completeSignIn(email.trim() || 'شماره موبایل');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود با کد ناموفق بود.');
    } finally {
      setOtpBusy(false);
    }
  }, [phone, otpCode, email, completeSignIn]);

  const submit = useCallback(
    async (event: React.FormEvent) => {
      event.preventDefault();
      setError(null);
      setBlockedAccount(null);

      if (codeMode && mode === 'phone') {
        await (otpStage === 'request' ? sendCode() : submitCode());
        return;
      }

      setBusy(true);
      try {
        let loginEmail = email.trim();

        if (mode === 'phone') {
          const normalized = normalizePhone(phone);
          if (!normalized) throw new Error('شماره موبایل معتبر نیست. نمونه درست: ۰۹۱۲۱۲۳۴۵۶۷');
          if (!password) throw new Error('رمز عبور را وارد کنید.');

          const check = await adminPhoneLogin(normalized, password);
          if (!check.ok) {
            throw new Error(
              check.error === 'rate_limited'
                ? 'تعداد تلاش‌های ناموفق زیاد شده است. ۱۰ دقیقه دیگر دوباره امتحان کنید.'
                : 'شماره موبایل یا رمز عبور نادرست است. اگر تازه راه‌اندازی کرده‌اید، یک‌بار با ایمیل وارد شوید و از بخش «کاربران و قالب‌ها» شماره ورود خود را ثبت کنید.',
            );
          }
          loginEmail = check.email ?? '';
          if (!loginEmail) throw new Error('برای این شماره حساب مدیریتی فعالی پیدا نشد.');
        }

        await signIn(loginEmail, password);
        await completeSignIn(loginEmail);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ورود ناموفق بود.');
      } finally {
        setBusy(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, codeMode, otpStage, email, phone, password, otpCode, signIn, completeSignIn, sendCode, submitCode],
  );

  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg">
      <div className="pointer-events-none absolute inset-0 grid-lines opacity-[0.35]" />
      <div className="hero-glow pointer-events-none absolute -top-40 left-1/2 h-[36rem] w-[36rem] -translate-x-1/2 rounded-full opacity-70" />
      <div className="pointer-events-none absolute -bottom-32 right-[-10rem] h-[28rem] w-[28rem] rounded-full bg-accent/[0.07] blur-3xl" />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 py-6 sm:px-6">
        <header className="flex items-center justify-between">
          <Link to="/" className="group inline-flex items-center gap-3">
            <LogoMark size={34} />
            <div className="leading-tight">
              <p className="font-display text-[15px] font-bold text-ink">پیمانو</p>
              <p className="text-[10px] tracking-[0.2em] text-ink-muted">ADMIN CONSOLE</p>
            </div>
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] px-3 py-1.5 text-2xs text-ink-secondary transition hover:border-white/20 hover:text-ink"
          >
            <ArrowLeft className="size-3.5" />
            بازگشت به برنامه
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-8 py-10 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:py-14">
          {/* Right column (visually first in RTL): the gate form */}
          <div className="order-2 lg:order-1">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
              <Card className="relative overflow-hidden border-white/[0.09] bg-card/90 p-6 shadow-2xl sm:p-8">
                <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-accent/60 to-transparent" />

                <div className="mb-6 flex items-center justify-between gap-3">
                  <div>
                    <p className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent/[0.08] px-2.5 py-1 text-[10px] text-accent-soft">
                      <KeyRound className="size-3" />
                      ورود محدود
                    </p>
                    <h1 className="font-display text-[20px] font-bold text-ink sm:text-[22px]">اتاق فرمان پیمانو</h1>
                    <p className="mt-1 text-[12px] leading-6 text-ink-muted">
                      با شماره موبایل یا ایمیل سازمانی وارد شوید؛ هر نشست با نقش مدیریتی و گزارش حسابرسی ثبت می‌شود.
                    </p>
                  </div>
                  <div className="hidden shrink-0 sm:block">
                    <div className="animate-pulse-ring rounded-2xl border border-accent/25 bg-accent/[0.07] p-2.5">
                      <Fingerprint className="size-6 text-accent" />
                    </div>
                  </div>
                </div>

                {session && !loading && !isAdmin && blockedAccount && (
                  <div className="mb-4">
                    <Callout tone="danger" title="دسترسی مدیریتی ندارید">
                      حساب <span dir="ltr">{blockedAccount}</span> با موفقیت خارج شد. اگر باید مدیر باشید، از مالک
                      پلتفرم بخواهید نقش شما را ثبت کند.
                    </Callout>
                  </div>
                )}
                {session && !loading && !isAdmin && !blockedAccount && (
                  <div className="mb-4">
                    <Callout tone="warning" title="حساب شما مدیر نیست">
                      با حساب فعلی وارد شده‌اید اما نقش مدیریتی ندارید.
                      <button
                        type="button"
                        onClick={async () => {
                          await signOut();
                          setError(null);
                        }}
                        className="mt-1 block text-accent-soft underline-offset-4 hover:underline"
                      >
                        خارج شدن از این حساب
                      </button>
                    </Callout>
                  </div>
                )}

                <form onSubmit={submit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-black/25 p-1">
                    {([
                      { key: 'phone' as const, label: 'شماره موبایل', icon: Smartphone },
                      { key: 'email' as const, label: 'ایمیل', icon: Mail },
                    ]).map((option) => {
                      const active = mode === option.key;
                      return (
                        <button
                          key={option.key}
                          type="button"
                          onClick={() => {
                            setMode(option.key);
                            setError(null);
                          }}
                          className={
                            active
                              ? 'flex items-center justify-center gap-1.5 rounded-lg bg-accent/[0.14] px-3 py-2 text-[12px] font-medium text-accent-soft shadow-[inset_0_0_0_1px_rgba(255,120,77,0.35)]'
                              : 'flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] text-ink-muted transition hover:text-ink'
                          }
                        >
                          <option.icon className="size-3.5" />
                          {option.label}
                        </button>
                      );
                    })}
                  </div>

                  {mode === 'phone' ? (
                    <Field
                      label="شماره موبایل مدیر"
                      required
                      htmlFor="admin-phone"
                      hint="با ۰۹ یا +98 هر دو قابل ورود است؛ ارقام فارسی هم پذیرفته می‌شود."
                    >
                      <div className="relative">
                        <Smartphone className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                        <Input
                          id="admin-phone"
                          type="tel"
                          dir="ltr"
                          inputMode="tel"
                          autoComplete="tel"
                          className="pr-10 text-left num"
                          placeholder="0912 123 4567"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                        />
                      </div>
                    </Field>
                  ) : (
                    <Field label="ایمیل سازمانی" required htmlFor="admin-email">
                      <div className="relative">
                        <Mail className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                        <Input
                          id="admin-email"
                          type="email"
                          dir="ltr"
                          autoComplete="username"
                          className="pr-10 text-left"
                          placeholder="you@peymano.app"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </div>
                    </Field>
                  )}

                  {codeMode && mode === 'phone' ? (
                    <div className="space-y-3">
                      {otpStage === 'request' ? (
                        <p className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[11px] leading-6 text-ink-muted">
                          یک کد ۶ رقمی به همین شماره پیامک می‌شود؛ با آن بدون رمز عبور وارد می‌شوید. کد فقط برای
                          شماره‌هایی ارسال می‌شود که برای یک مدیر ثبت شده باشند.
                        </p>
                      ) : (
                        <Field
                          label="کد ۶ رقمی پیامکی"
                          required
                          htmlFor="admin-otp"
                          hint="کد ۵ دقیقه اعتبار دارد و یک‌بار مصرف است."
                        >
                          <div className="relative">
                            <ShieldCheck className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                            <Input
                              id="admin-otp"
                              dir="ltr"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              className="pr-10 text-center num tracking-[0.5em]"
                              placeholder="······"
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/[^0-9۰-۹]/g, ''))}
                              required
                            />
                          </div>
                        </Field>
                      )}
                      {otpStage === 'verify' && (
                        <div className="flex items-center justify-between text-[11px] text-ink-muted">
                          <button
                            type="button"
                            onClick={sendCode}
                            disabled={otpBusy}
                            className="transition hover:text-accent-soft"
                          >
                            ارسال کد تازه
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOtpStage('request');
                              setOtpCode('');
                              setError(null);
                            }}
                            className="transition hover:text-ink"
                          >
                            تغییر شماره
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <Field label="رمز عبور" required htmlFor="admin-password">
                      <div className="relative">
                        <Lock className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted" />
                        <Input
                          id="admin-password"
                          type="password"
                          dir="ltr"
                          autoComplete="current-password"
                          className="pr-10 text-left"
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                    </Field>
                  )}

                  {error && <Callout tone="danger">{error}</Callout>}

                  <Button
                    type="submit"
                    fullWidth
                    size="lg"
                    loading={codeMode && mode === 'phone' ? otpBusy : busy}
                    leftIcon={
                      codeMode && mode === 'phone' ? <Smartphone className="size-4" /> : <Lock className="size-4" />
                    }
                  >
                    {codeMode && mode === 'phone'
                      ? otpStage === 'request'
                        ? 'ارسال کد پیامکی'
                        : 'تأیید و ورود'
                      : 'ورود به اتاق فرمان'}
                  </Button>

                  {mode === 'phone' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCodeMode((v) => !v);
                        setOtpStage('request');
                        setOtpCode('');
                        setError(null);
                      }}
                      className="block w-full text-center text-[11px] text-accent-soft underline-offset-4 transition hover:underline"
                    >
                      {codeMode ? 'ورود با رمز عبور' : 'ورود با کد پیامکی، بدون رمز عبور'}
                    </button>
                  )}

                  <p className="flex items-start gap-1.5 rounded-lg bg-white/[0.02] px-2.5 py-2 text-[10px] leading-5 text-ink-muted">
                    <UserRound className="mt-0.5 size-3 shrink-0" />
                    ورود با شماره موبایل فقط برای مدیرانی فعال است که «شماره ورود» آن‌ها توسط مدیر ارشد ثبت شده باشد.
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <Link to="/auth?mode=recover" className="transition hover:text-ink">
                      بازیابی رمز عبور
                    </Link>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="relative flex size-1.5">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-ok/70" />
                        <span className="relative inline-flex size-1.5 rounded-full bg-ok" />
                      </span>
                      اتصال امن
                    </span>
                  </div>
                </form>

                {noAdminYet && (
                  <>
                    <Separator className="my-5" />
                    <Callout tone="accent" title="هنوز هیچ مدیری ثبت نشده است">
                      برای نخستین راه‌اندازی، پس از ثبت‌نام در پیمانو این دستور را یک‌بار در SQL Editor پنل Supabase
                      اجرا کنید. بعد از آن این بخش قفل می‌شود و نقش‌ها فقط از داخل پنل مدیریت تعیین می‌شوند.
                      <div className="mt-3 rounded-xl border border-black/30 bg-black/40 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="text-[10px] text-ink-muted">SQL</span>
                          <CopyButton value={BOOTSTRAP_SQL} label="کپی" />
                        </div>
                        <pre className="overflow-x-auto text-left font-mono text-[9px] leading-5 text-ink-secondary" dir="ltr">
                          {BOOTSTRAP_SQL}
                        </pre>
                      </div>
                    </Callout>
                  </>
                )}
              </Card>
            </motion.div>
          </div>

          {/* Left column: brand + roles */}
          <div className="order-1 lg:order-2">
            <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }}>
              <div className="mb-6 flex items-center gap-4">
                <div className="relative">
                  <div className="absolute inset-0 animate-pulse-ring rounded-3xl bg-accent/20 blur-xl" />
                  <div className="relative rounded-3xl border border-white/[0.08] bg-white/[0.03] p-3.5 backdrop-blur">
                    <LogoMark size={44} />
                  </div>
                </div>
                <div>
                  <p className="inline-flex items-center gap-1.5 text-[10px] tracking-[0.18em] text-accent-soft">
                    <Sparkles className="size-3" /> PEYMANO CONTROL ROOM
                  </p>
                  <h2 className="text-gradient mt-1 font-display text-[22px] font-black leading-tight sm:text-[26px]">
                    سه نقش، یک سطح دسترسی دقیق
                  </h2>
                </div>
              </div>

              <p className="mb-5 max-w-md text-[12px] leading-7 text-ink-secondary">
                هر مدیر فقط همان چیزی را می‌بیند که نقشش اجازه می‌دهد. همه بررسی‌ها سمت پایگاه داده با سیاست‌های
                RLS اعمال می‌شوند و هیچ دسترسی‌ای از سمت مرورگر قابل جعل نیست.
              </p>

              <div className="space-y-2.5">
                {GATE_ROLES.map((role, index) => (
                  <motion.div
                    key={role.title}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.4, delay: 0.12 + index * 0.07 }}
                    className="group flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition hover:border-accent/25 hover:bg-white/[0.04]"
                  >
                    <div className="rounded-xl border border-white/[0.07] bg-black/25 p-2 text-accent-soft">
                      <role.icon className="size-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-ink">{role.title}</p>
                      <p className="mt-0.5 text-[11px] leading-6 text-ink-muted">{role.body}</p>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <Badge tone="success" dot>
                  بررسی انسانی
                </Badge>
                <Badge tone="neutral">RLS روی همه جداول</Badge>
                <Badge tone="neutral">لاگ حسابرسی تغییرناپذیر</Badge>
                {adminRole && <Badge tone="accent">{ADMIN_ROLE_LABELS[adminRole]}</Badge>}
              </div>
            </motion.div>
          </div>
        </main>

        <footer className="flex flex-col items-center justify-between gap-2 border-t border-white/[0.05] pt-4 text-[10px] text-ink-muted sm:flex-row">
          <span>© {new Date().getFullYear()} پیمانو — دسترسی مدیریتی ثبت و پایش می‌شود.</span>
          <span>هر تلاش ورود ناموفق در گزارش‌های امنیتی قابل ردیابی است.</span>
        </footer>
      </div>
    </div>
  );
}
