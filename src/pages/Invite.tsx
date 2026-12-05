import { motion } from 'framer-motion';
import { ArrowLeft, CalendarClock, ShieldCheck, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Brand } from '@/components/brand/Brand';
import { Callout, useToast } from '@/components/ui/feedback';
import { Badge, Button, Card, Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { acceptInvitation, previewInvitation } from '@/lib/api';
import { faDate } from '@/lib/utils';

type Preview = Awaited<ReturnType<typeof previewInvitation>>;

export default function Invite() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { session, refresh } = useAuth();
  const { push } = useToast();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      if (!token) return;
      try {
        const res = await previewInvitation(token);
        setPreview(res);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'بررسی لینک دعوت ناموفق بود.');
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  const accept = async () => {
    if (!token) return;
    setAccepting(true);
    try {
      const res = await acceptInvitation(token);
      await refresh();
      push({ kind: 'success', title: 'به قرارداد پیوستید', description: 'مرحله بعد: احراز هویت شما.' });
      navigate(`/contracts/${res.contract_id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'پیوستن به قرارداد ناموفق بود.');
    } finally {
      setAccepting(false);
    }
  };

  const nextUrl = `/invite/${token ?? ''}`;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="border-b border-white/[0.06]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Link to="/">
            <Brand size="sm" />
          </Link>
          {!session && (
            <Link to={`/auth?next=${encodeURIComponent(nextUrl)}`} className="text-2xs text-accent-soft">
              ورود / ثبت‌نام
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto w-full max-w-xl px-4 py-10">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner className="size-6" />
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <Card className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/12 text-accent-soft">
                  <UserPlus className="size-5" />
                </span>
                {preview?.valid ? <Badge tone="success" dot>دعوت‌نامه معتبر</Badge> : <Badge tone="danger" dot>غیرمعتبر</Badge>}
              </div>

              {preview?.valid ? (
                <>
                  <h1 className="font-display text-xl font-bold text-ink">دعوت به قرارداد</h1>
                  <p className="mt-2 text-[13px] leading-7 text-ink-secondary">
                    <span className="text-ink">{preview.inviter}</span> شما را به‌عنوان طرف دوم قرارداد
                    «<span className="text-ink">{preview.contract_title}</span>» دعوت کرده است.
                  </p>

                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <CalendarClock className="size-3.5" /> اعتبار لینک
                      </span>
                      <span className="text-[11px] text-ink">{faDate(preview.expires_at)}</span>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted">
                        <ShieldCheck className="size-3.5" /> نقش شما
                      </span>
                      <span className="text-[11px] text-ink">طرف دوم قرارداد</span>
                    </div>
                  </div>

                  <Callout tone="info" className="mt-4">
                    برای پیوستن باید حساب داشته باشید و احراز هویت خود را انجام دهید. مدارک هویتی شما برای طرف
                    دیگر قرارداد قابل مشاهده نیست.
                  </Callout>

                  {error && <Callout tone="danger" className="mt-4">{error}</Callout>}

                  <div className="mt-5">
                    {session ? (
                      <Button fullWidth size="lg" loading={accepting} onClick={accept} leftIcon={<ArrowLeft className="size-4" />}>
                        پیوستن به قرارداد
                      </Button>
                    ) : (
                      <Link to={`/auth?next=${encodeURIComponent(nextUrl)}`}>
                        <Button fullWidth size="lg">
                          ورود یا ثبت‌نام برای پیوستن
                        </Button>
                      </Link>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <h1 className="font-display text-xl font-bold text-ink">این لینک قابل استفاده نیست</h1>
                  <p className="mt-2 text-[13px] leading-7 text-ink-secondary">
                    {reasonText(preview?.reason)}
                  </p>
                  <Link to="/" className="mt-5 block">
                    <Button variant="secondary" fullWidth>
                      بازگشت به صفحه اصلی
                    </Button>
                  </Link>
                </>
              )}
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}

function reasonText(reason?: string): string {
  switch (reason) {
    case 'expired':
      return 'مهلت این دعوت‌نامه به پایان رسیده است. از طرف اول بخواهید لینک جدید بسازد.';
    case 'revoked':
      return 'این دعوت‌نامه توسط طرف اول لغو شده است.';
    case 'used':
      return 'این لینک قبلاً استفاده شده است و فقط یک بار قابل استفاده بود.';
    case 'not_found':
      return 'لینک دعوت معتبر نیست.';
    default:
      return 'لینک دعوت نامعتبر، منقضی یا لغو شده است.';
  }
}
