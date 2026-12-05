import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, Clock, FileCheck2, IdCard, ShieldCheck, Upload, Video as VideoIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileDropzone, type PickedFile } from '@/components/ui/FileDropzone';
import { VideoRecorder, type RecordedVideo } from '@/components/verification/VideoRecorder';
import { Callout, useToast } from '@/components/ui/feedback';
import { PageHeader, Stepper, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Checkbox, Field, Input, Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { newChallenge, startVerification, submitVerification, uploadPrivate } from '@/lib/api';
import { CONSENT_VERSION } from '@/lib/constants';
import { BUCKETS, supabase } from '@/lib/supabase';
import { faDate, faNum, identityDeclaration, sha256Hex } from '@/lib/utils';
import type { VerificationRequest } from '@/lib/types';

const steps = [
  { key: 'intro', label: 'شروع' },
  { key: 'profile', label: 'اطلاعات هویتی' },
  { key: 'document', label: 'مدرک شناسایی' },
  { key: 'video', label: 'ویدیوی تأیید' },
  { key: 'review', label: 'بررسی' },
];

export default function Verification() {
  const { user, profile, identity, verification, refresh, displayName } = useAuth();
  const { push } = useToast();

  const [request, setRequest] = useState<VerificationRequest | null>(verification);
  const [step, setStep] = useState(1);
  const [consent, setConsent] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [front, setFront] = useState<PickedFile | null>(null);
  const [back, setBack] = useState<PickedFile | null>(null);
  const [video, setVideo] = useState<RecordedVideo | null>(null);
  const [challenge, setChallenge] = useState<{ id: string; phrase: string; expires_at: string } | null>(null);
  const [loadingChallenge, setLoadingChallenge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Always ask the server for the latest status when this page opens.
  useEffect(() => {
    void refresh();
  }, [refresh]);
  const [history, setHistory] = useState<{ action: string; to_status: string; reason: string | null; created_at: string }[]>([]);

  const status = request?.status ?? 'not_started';
  const locked = ['submitted', 'under_review', 'approved'].includes(status);
  const needsResubmission = ['rejected', 'resubmission_required'].includes(status);

  useEffect(() => setRequest(verification), [verification]);

  useEffect(() => {
    if (!request) return;
    supabase
      .from('verification_history')
      .select('action, to_status, reason, created_at')
      .eq('request_id', request.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => setHistory((data as typeof history) ?? []));
  }, [request]);

  const profileIncomplete = useMemo(
    () => !identity?.legal_first_name || !identity?.birth_date || !identity?.consent_at,
    [identity],
  );

  const begin = async () => {
    setError(null);
    if (!consent || !agreeTerms) {
      setError('برای شروع باید هر دو مورد را تأیید کنید.');
      return;
    }
    try {
      setUploadProgress('در حال ایجاد درخواست…');
      const created = await startVerification();
      setRequest(created);
      await refresh();
      if (profileIncomplete) {
        setStep(1);
      } else {
        setStep(2);
      }
      push({ kind: 'info', title: 'درخواست احراز هویت ایجاد شد' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ایجاد درخواست ناموفق بود.');
    } finally {
      setUploadProgress(null);
    }
  };

  const loadChallenge = async () => {
    if (!request) return;
    setLoadingChallenge(true);
    setError(null);
    try {
      const ch = await newChallenge(request.id);
      setChallenge(ch);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'دریافت عبارت تأیید ناموفق بود.');
    } finally {
      setLoadingChallenge(false);
    }
  };

  const submit = async () => {
    if (!request || !user) return;
    setError(null);
    if (!front) {
      setError('بارگذاری تصویر روی مدرک شناسایی الزامی است.');
      return;
    }
    if (!video) {
      setError('ضبط ویدیوی تأیید هویت الزامی است.');
      return;
    }
    if (!challenge) {
      setError('عبارت تأیید دریافت نشده است. مرحله ویدیو را دوباره انجام دهید.');
      return;
    }
    setSubmitting(true);
    try {
      const stamp = Date.now();
      const docs: { kind: string; path: string; mime: string; size: number; hash: string }[] = [];

      setUploadProgress('بارگذاری مدرک شناسایی…');
      const frontPath = `${user.id}/${request.id}/front-${stamp}.${extOf(front.file)}`;
      await uploadPrivate(BUCKETS.identity, frontPath, front.file, front.file.type);
      docs.push({
        kind: 'front',
        path: frontPath,
        mime: front.file.type,
        size: front.file.size,
        hash: await sha256Hex(await front.file.arrayBuffer().then(bufToHex)),
      });

      if (back) {
        const backPath = `${user.id}/${request.id}/back-${stamp}.${extOf(back.file)}`;
        await uploadPrivate(BUCKETS.identity, backPath, back.file, back.file.type);
        docs.push({
          kind: 'back',
          path: backPath,
          mime: back.file.type,
          size: back.file.size,
          hash: await sha256Hex(await back.file.arrayBuffer().then(bufToHex)),
        });
      }

      setUploadProgress('بارگذاری ویدیوی تأیید…');
      const videoPath = `${user.id}/${request.id}/video-${stamp}.webm`;
      await uploadPrivate(BUCKETS.videos, videoPath, video.blob, video.blob.type || 'video/webm');

      setUploadProgress('ثبت درخواست…');
      const result = await submitVerification({
        requestId: request.id,
        challengeId: challenge.id,
        documents: docs,
        video: { path: videoPath, mime: video.blob.type || 'video/webm', size: video.blob.size, duration: video.duration },
      });

      await refresh();
      push({
        kind: 'success',
        title: 'درخواست احراز هویت ارسال شد',
        description: `شماره پیگیری: ${result.reference_code}`,
      });
      setStep(4);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'ارسال درخواست ناموفق بود.';
      setError(
        message.includes('duplicate') || message.includes('already exists')
          ? 'این فایل قبلاً بارگذاری شده است. صفحه را دوباره بارگذاری کنید و مجدداً تلاش کنید.'
          : message,
      );
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="احراز هویت"
        description="هویت شما با بررسی انسانی کارشناسان پیمانو تأیید می‌شود. این مرحله برای نهایی‌سازی قرارداد الزامی است."
        actions={<VerificationStatusBadge status={status} />}
      />

      <div className="mb-6 rounded-2xl border border-white/[0.07] bg-surface/60 p-2">
        <Stepper steps={steps} current={locked ? 4 : step} maxReached={locked ? 4 : step} />
      </div>

      {/* Approved */}
      {status === 'approved' && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="rounded-3xl border border-ok/25 bg-ok/[0.06] p-6 text-center">
            <CheckCircle2 className="mx-auto mb-3 size-10 text-ok" />
            <h2 className="font-display text-lg font-bold text-ink">احراز هویت شما با موفقیت تأیید شد.</h2>
            <p className="mx-auto mt-2 max-w-md text-[13px] leading-7 text-ink-secondary">
              حالا باید طرف دوم قرارداد را دعوت کنید. پس از تأیید هویت او، نسخه نهایی برای شما و او برای تأیید
              الکترونیکی باز می‌شود.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Link to="/contracts">
                <Button>رفتن به قراردادهای من</Button>
              </Link>
              <Link to="/contracts/new">
                <Button variant="outline">ساخت قرارداد جدید</Button>
              </Link>
            </div>
          </div>
          <HistoryList history={history} />
        </motion.div>
      )}

      {/* Under review / submitted */}
      {(status === 'submitted' || status === 'under_review' || status === 'waiting_for_submission') && (
        <div className="space-y-4">
          {status === 'waiting_for_submission' ? null : (
            <div className="rounded-3xl border border-white/[0.07] bg-card/80 p-6">
              <div className="flex items-start gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#57B8E4]/12 text-[#8FD6F6]">
                  <Clock className="size-5" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-ink">درخواست شما در حال بررسی است</h2>
                  <p className="mt-1.5 text-[13px] leading-7 text-ink-secondary">
                    کارشناسان پیمانو مدارک شما را بررسی می‌کنند. زمان معمول بررسی کمتر از ۲۴ ساعت کاری است.
                    نتیجه از طریق اعلان‌ها و همین صفحه اعلام می‌شود.
                  </p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    <InfoRow label="شماره پیگیری" value={request?.reference_code ?? '—'} mono />
                    <InfoRow label="تاریخ ارسال" value={faDate(request?.submitted_at)} />
                  </div>
                </div>
              </div>
            </div>
          )}
          <HistoryList history={history} />
        </div>
      )}

      {/* Rejected / resubmission */}
      {needsResubmission && (
        <div className="mb-4">
          <Callout tone="danger" title="نیاز به اصلاح یا ارسال مجدد">
            {request?.decision_reason || 'کارشناس درخواست شما را نیازمند اصلاح تشخیص داده است.'}
            <div className="mt-3">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setRequest(null);
                  setConsent(false);
                  setAgreeTerms(false);
                  setFront(null);
                  setBack(null);
                  setVideo(null);
                  setChallenge(null);
                }}
              >
                شروع ارسال مجدد
              </Button>
            </div>
          </Callout>
        </div>
      )}

      {/* Flow */}
      {!locked && status !== 'approved' && (!request || needsResubmission === false) && (
        <div className="space-y-4">
          {step === 1 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.07] bg-card/80 p-5 md:p-6">
              <h2 className="font-display text-base font-bold text-ink">قبل از شروع بخوانید</h2>
              <ul className="mt-3 space-y-2.5 text-[13px] leading-7 text-ink-secondary">
                {[
                  'برای تأیید هویت باید یک مدرک عکس‌دار معتبر (کارت ملی، گذرنامه یا مدرک مشابه) بارگذاری کنید.',
                  'یک ویدیوی کوتاه ضبط می‌کنید که در آن عبارت یک‌بارمصرف نمایش‌داده‌شده را می‌خوانید.',
                  'مدارک فقط برای کارشناسان مجاز احراز هویت قابل مشاهده است و طرف دیگر قرارداد به آن دسترسی ندارد.',
                  'ملاحظات امنیتی: ویدیو برای تشخیص خودکار چهره پردازش نمی‌شود؛ تصمیم نهایی انسانی است.',
                ].map((t) => (
                  <li key={t} className="flex gap-2">
                    <CheckCircle2 className="mt-1 size-4 shrink-0 text-ok" />
                    {t}
                  </li>
                ))}
              </ul>

              <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                <p className="text-[12.5px] leading-7 text-ink">{identityDeclaration(displayName || '……')}</p>
              </div>

              <div className="mt-3 space-y-2.5">
                <Checkbox checked={agreeTerms} onChange={setAgreeTerms} label="بیانیه بالا را می‌پذیرم." />
                <Checkbox
                  checked={consent}
                  onChange={setConsent}
                  label="رضایت می‌دهم مدارک و ویدیوی من برای بررسی احراز هویت پردازش و نگهداری شود."
                  description={`نسخه رضایت‌نامه: ${CONSENT_VERSION}`}
                />
              </div>

              {profileIncomplete && (
                <Callout tone="warning" className="mt-4" title="اطلاعات هویتی ناقص است">
                  برای تطبیق مدرک، ابتدا اطلاعات هویتی خود را در پروفایل کامل کنید.
                  <div className="mt-2">
                    <Link to="/profile" className="text-accent-soft underline-offset-4 hover:underline">
                      تکمیل پروفایل هویتی
                    </Link>
                  </div>
                </Callout>
              )}

              {error && <Callout tone="danger" className="mt-4">{error}</Callout>}

              <div className="mt-5 flex items-center justify-between">
                <span className="text-[10px] text-ink-muted">نام: {displayName}</span>
                <Button onClick={begin} loading={Boolean(uploadProgress)} disabled={profileIncomplete} rightIcon={<ArrowLeft className="size-4" />}>
                  شروع فرآیند
                </Button>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.07] bg-card/80 p-5 md:p-6">
              <div className="mb-4 flex items-center gap-2">
                <IdCard className="size-4 text-accent-soft" />
                <h2 className="font-display text-base font-bold text-ink">بارگذاری مدرک شناسایی</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <FileDropzone
                  label="روی مدرک"
                  required
                  hint="کارت ملی، گذرنامه یا مدرک عکس‌دار — حداکثر ۸ مگابایت"
                  value={front}
                  onChange={setFront}
                />
                <FileDropzone
                  label="پشت مدرک (اختیاری)"
                  hint="در صورت وجود اطلاعات در پشت کارت"
                  value={back}
                  onChange={setBack}
                />
              </div>
              <p className="mt-3 text-[10px] leading-5 text-ink-muted">
                فایل‌ها در فضای خصوصی ذخیره می‌شوند و لینک عمومی ندارند. هر فایل با اثر انگشت SHA-256 ثبت می‌شود.
              </p>

              {error && <Callout tone="danger" className="mt-4">{error}</Callout>}

              <div className="mt-5 flex items-center justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  بازگشت
                </Button>
                <Button
                  onClick={() => {
                    if (!front) {
                      setError('تصویر روی مدرک الزامی است.');
                      return;
                    }
                    setError(null);
                    setStep(3);
                    if (!challenge) loadChallenge();
                  }}
                >
                  ادامه به ویدیو
                </Button>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-3xl border border-white/[0.07] bg-card/80 p-5 md:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <VideoIcon className="size-4 text-accent-soft" />
                  <h2 className="font-display text-base font-bold text-ink">ویدیوی تأیید هویت</h2>
                </div>
                {loadingChallenge && <Spinner className="size-4" />}
              </div>

              {!challenge ? (
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-6 text-center">
                  <p className="text-[13px] text-ink-secondary">دریافت عبارت یک‌بارمصرف…</p>
                  <Button size="sm" className="mt-3" onClick={loadChallenge} loading={loadingChallenge}>
                    دریافت عبارت
                  </Button>
                </div>
              ) : (
                <VideoRecorder phrase={challenge.phrase} value={video} onRecorded={setVideo} onClear={() => setVideo(null)} />
              )}

              {error && <Callout tone="danger" className="mt-4">{error}</Callout>}
              {uploadProgress && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-accent/20 bg-accent/[0.06] px-3 py-2 text-2xs text-accent-soft">
                  <Spinner className="size-3.5" /> {uploadProgress}
                </div>
              )}

              <div className="mt-5 flex items-center justify-between">
                <Button variant="ghost" onClick={() => setStep(2)}>
                  بازگشت
                </Button>
                <Button onClick={submit} loading={submitting} disabled={!video || !challenge} leftIcon={<Upload className="size-4" />}>
                  ارسال نهایی برای بررسی
                </Button>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <div className="rounded-3xl border border-ok/25 bg-ok/[0.06] p-6 text-center">
              <CheckCircle2 className="mx-auto mb-3 size-10 text-ok" />
              <h2 className="font-display text-lg font-bold text-ink">درخواست شما ثبت شد</h2>
              <p className="mx-auto mt-2 max-w-md text-[13px] leading-7 text-ink-secondary">
                شماره پیگیری شما <span className="font-medium text-ink num">{request?.reference_code}</span> است.
                نتیجه بررسی از طریق اعلان‌ها اطلاع‌رسانی می‌شود.
              </p>
              <div className="mt-5 flex justify-center gap-2">
                <Link to="/dashboard">
                  <Button>بازگشت به خانه</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Existing request but no active flow */}
      {!locked && status === 'not_started' && step !== 1 && null}

      {history.length > 0 && !locked && <HistoryList history={history} className="mt-4" />}
    </div>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
      <p className="text-[10px] text-ink-muted">{label}</p>
      <p className={`mt-0.5 text-[12px] text-ink ${mono ? 'num' : ''}`}>{value}</p>
    </div>
  );
}

function HistoryList({ history, className }: { history: { action: string; to_status: string; reason: string | null; created_at: string }[]; className?: string }) {
  if (!history.length) return null;
  const labels: Record<string, string> = {
    submitted: 'ارسال درخواست',
    approved: 'تأیید',
    rejected: 'رد درخواست',
    resubmission_required: 'درخواست ارسال مجدد',
    created: 'ایجاد درخواست',
  };
  return (
    <div className={className}>
      <div className="rounded-2xl border border-white/[0.07] bg-surface/50 p-4">
        <div className="mb-3 flex items-center gap-2">
          <FileCheck2 className="size-4 text-ink-muted" />
          <p className="text-[12px] font-medium text-ink-secondary">تاریخچه بررسی</p>
        </div>
        <ul className="space-y-2.5">
          {history.map((h, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent/70" />
              <div>
                <p className="text-[12px] text-ink">
                  {labels[h.to_status] ?? h.to_status} <span className="text-[10px] text-ink-muted">— {faDate(h.created_at)}</span>
                </p>
                {h.reason && <p className="mt-0.5 text-[11px] leading-5 text-ink-muted">{h.reason}</p>}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function extOf(file: File): string {
  const fromName = file.name.split('.').pop();
  if (fromName && fromName.length <= 4) return fromName.toLowerCase();
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

function bufToHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
