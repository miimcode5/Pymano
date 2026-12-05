import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Brand, LogoMark } from '@/components/brand/Brand';
import { Callout, useToast } from '@/components/ui/feedback';
import { Button, Field, Input } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';

type Mode = 'login' | 'register' | 'recover';

export default function Auth() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { signIn, signUp, resetPassword, session, profile, refresh } = useAuth();
  const { push } = useToast();

  const initialMode = (params.get('mode') as Mode) || 'login';
  const [mode, setMode] = useState<Mode>(['login', 'register', 'recover'].includes(initialMode) ? initialMode : 'login');
  const next = params.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  // Password-recovery links land back here with a session; send the user to the profile form.
  useEffect(() => {
    if (session && params.get('mode') === 'reset') {
      push({ kind: 'info', title: 'رمز جدید را در پروفایل تنظیم کنید' });
      navigate('/profile', { replace: true });
    }
  }, [session, params, navigate, push]);

  useEffect(() => {
    if (!session || mode === 'recover') return;
    if (profile && !profile.onboarding_completed) {
      navigate('/onboarding', { replace: true });
      return;
    }
    navigate(next && next.startsWith('/') ? next : '/dashboard', { replace: true });
  }, [session, profile, next, navigate, mode]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await signIn(email.trim(), password);
      } else if (mode === 'register') {
        if (password.length < 8) throw new Error('رمز عبور باید حداقل ۸ کاراکتر باشد.');
        if (password !== confirm) throw new Error('تکرار رمز عبور مطابقت ندارد.');
        const { needsEmailConfirm } = await signUp(email.trim(), password, {
          first_name: firstName.trim() || undefined,
          last_name: lastName.trim() || undefined,
        });
        if (needsEmailConfirm) {
          setNeedsConfirm(true);
          push({ kind: 'success', title: 'ثبت‌نام انجام شد', description: 'لینک تأیید به ایمیل شما ارسال شد.' });
        } else {
          await refresh();
          push({ kind: 'success', title: 'خوش آمدید!', description: 'برای ادامه، پروفایل خود را تکمیل کنید.' });
          navigate('/onboarding', { replace: true });
        }
      } else {
        await resetPassword(email.trim());
        push({ kind: 'success', title: 'ایمیل بازیابی ارسال شد', description: 'صندوق ورودی خود را بررسی کنید.' });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'خطای نامشخص';
      setError(translateAuthError(message));
    } finally {
      setLoading(false);
    }
  };

  const resend = async () => {
    const { error: resendError } = await supabase.auth.resend({ type: 'signup', email: email.trim() });
    push(
      resendError
        ? { kind: 'error', title: 'ارسال نشد', description: resendError.message }
        : { kind: 'success', title: 'ایمیل تأیید مجدداً ارسال شد' },
    );
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_520px]">
      {/* Brand panel */}
      <div className="relative hidden overflow-hidden border-l border-white/[0.06] bg-surface/40 p-10 lg:flex lg:flex-col">
        <div className="hero-glow absolute inset-0" />
        <div className="grid-lines absolute inset-0" />
        <div className="relative">
          <Link to="/">
            <Brand size="lg" />
          </Link>
        </div>
        <div className="relative my-auto max-w-md">
          <h2 className="font-display text-[30px] font-black leading-[1.4] text-ink">
            قرارداد حرفه‌ای،<br />
            <span className="text-gradient">با اطمینان دوطرفه.</span>
          </h2>
          <p className="mt-4 text-[13px] leading-7 text-ink-secondary">
            در پیمانو هر دو طرف هویت را تأیید می‌کنند و همان نسخه نهایی قرارداد را مستقل امضا می‌کنند. سند نهایی
            همیشه در دسترس شماست.
          </p>
          <ul className="mt-8 space-y-3">
            {[
              'شش گام ساده با ذخیره خودکار',
              'احراز هویت با مدرک و ویدیوی شخصی',
              'تأیید نسخه یکسان توسط هر دو طرف',
              'خروجی PDF و DOCX با فونت رسمی پیمانو',
            ].map((t) => (
              <li key={t} className="flex items-start gap-2.5 text-[12px] text-ink-secondary">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-[10px] text-ink-muted">
          مدارک هویتی شما خصوصی است و فقط برای کارشناس مجاز نمایش داده می‌شود.
        </p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/">
              <Brand />
            </Link>
            <Link to="/" className="text-2xs text-ink-muted">
              بازگشت
            </Link>
          </div>

          {needsConfirm ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <LogoMark size={40} className="mb-5" />
              <h1 className="font-display text-xl font-bold text-ink">ایمیل خود را تأیید کنید</h1>
              <p className="mt-2 text-[13px] leading-7 text-ink-secondary">
                لینک تأیید به <span className="text-ink" dir="ltr">{email}</span> ارسال شد. پس از تأیید، می‌توانید وارد شوید.
              </p>
              <div className="mt-6 space-y-2">
                <Button variant="secondary" fullWidth onClick={resend}>
                  ارسال مجدد ایمیل
                </Button>
                <Button
                  variant="ghost"
                  fullWidth
                  onClick={() => {
                    setNeedsConfirm(false);
                    setMode('login');
                  }}
                >
                  بازگشت به ورود
                </Button>
              </div>
            </motion.div>
          ) : (
            <>
              <h1 className="font-display text-xl font-bold text-ink">
                {mode === 'login' ? 'ورود به پیمانو' : mode === 'register' ? 'ساخت حساب جدید' : 'بازیابی رمز عبور'}
              </h1>
              <p className="mt-1.5 text-[12px] text-ink-muted">
                {mode === 'login'
                  ? 'برای مدیریت قراردادها وارد شوید.'
                  : mode === 'register'
                    ? 'در کمتر از یک دقیقه حساب بسازید.'
                    : 'لینک بازیابی را دریافت کنید.'}
              </p>

              <form onSubmit={submit} className="mt-7 space-y-4">
                {mode === 'register' && (
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="نام">
                      <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="نام" autoComplete="given-name" icon={<User className="size-4" />} />
                    </Field>
                    <Field label="نام خانوادگی">
                      <Input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="نام خانوادگی" autoComplete="family-name" />
                    </Field>
                  </div>
                )}

                <Field label="ایمیل" htmlFor="email" required>
                  <Input
                    id="email"
                    type="email"
                    dir="ltr"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    autoComplete="email"
                    icon={<Mail className="size-4" />}
                    className="text-left"
                  />
                </Field>

                {mode !== 'recover' && (
                  <Field label="رمز عبور" htmlFor="password" required hint={mode === 'register' ? 'حداقل ۸ کاراکتر' : undefined}>
                    <div className="relative">
                      <Input
                        id="password"
                        type={showPass ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                        icon={<Lock className="size-4" />}
                        className="pl-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass(!showPass)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted transition hover:text-ink"
                        aria-label={showPass ? 'پنهان کردن رمز' : 'نمایش رمز'}
                      >
                        {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </Field>
                )}

                {mode === 'register' && (
                  <Field label="تکرار رمز عبور" required>
                    <Input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="new-password"
                      icon={<Lock className="size-4" />}
                      invalid={Boolean(confirm) && confirm !== password}
                    />
                  </Field>
                )}

                {error && <Callout tone="danger">{error}</Callout>}

                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {mode === 'login' ? 'ورود' : mode === 'register' ? 'ساخت حساب' : 'ارسال لینک بازیابی'}
                </Button>
              </form>

              <div className="mt-5 space-y-2 text-center text-[12px] text-ink-muted">
                {mode === 'login' && (
                  <>
                    <p>
                      حساب ندارید؟{' '}
                      <button onClick={() => { setMode('register'); setError(null); }} className="text-accent-soft hover:text-accent">
                        ثبت‌نام کنید
                      </button>
                    </p>
                    <button onClick={() => { setMode('recover'); setError(null); }} className="text-ink-muted hover:text-ink">
                      رمز عبور را فراموش کرده‌اید؟
                    </button>
                  </>
                )}
                {mode === 'register' && (
                  <p>
                    حساب دارید؟{' '}
                    <button onClick={() => { setMode('login'); setError(null); }} className="text-accent-soft hover:text-accent">
                      وارد شوید
                    </button>
                  </p>
                )}
                {mode === 'recover' && (
                  <button onClick={() => setMode('login')} className="inline-flex items-center gap-1 text-accent-soft hover:text-accent">
                    <ArrowRight className="size-3.5" /> بازگشت به ورود
                  </button>
                )}
              </div>

              <div className="mt-8 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 text-[10px] leading-5 text-ink-muted">
                <ShieldCheck className="size-3.5 shrink-0 text-accent-soft" />
                ورود شما با نشست امن Supabase انجام می‌شود؛ رمز عبور هرگز در مرورگر ذخیره نمی‌شود.
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function translateAuthError(message: string): string {
  const map: Record<string, string> = {
    'Invalid login credentials': 'ایمیل یا رمز عبور نادرست است.',
    'Email not confirmed': 'ایمیل شما هنوز تأیید نشده است. لینک تأیید را بررسی کنید.',
    'User already registered': 'این ایمیل قبلاً ثبت‌نام کرده است.',
    'Password should be at least 6 characters': 'رمز عبور کوتاه است.',
    'Email rate limit exceeded': 'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.',
    'For security purposes, you can only request this after 60 seconds.': 'برای امنیت، ۶۰ ثانیه صبر کنید.',
  };
  return map[message] ?? message;
}
