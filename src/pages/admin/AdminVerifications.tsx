import { CheckCircle2, Clock, ExternalLink, FileText, PlayCircle, ShieldCheck, XCircle } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Callout, Modal, useToast } from '@/components/ui/feedback';
import { EmptyState, PageHeader, Tabs, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Card, Field, Spinner, Textarea } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { adminReview, adminVerificationQueue } from '@/lib/api';
import { BUCKETS, supabase } from '@/lib/supabase';
import type { IdentityProfile } from '@/lib/types';
import { faDate, faDateTime } from '@/lib/utils';

type QueueRow = {
  id: string;
  user_id: string;
  reference_code: string;
  status: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  decision_reason: string | null;
  resubmission_count: number;
  profiles?: { email?: string; first_name?: string; last_name?: string };
};

const FILTERS = [
  { key: 'under_review', label: 'در انتظار بررسی' },
  { key: 'submitted', label: 'ارسال شده' },
  { key: 'approved', label: 'تأیید شده' },
  { key: 'rejected', label: 'رد شده' },
  { key: 'resubmission_required', label: 'ارسال مجدد' },
  { key: 'all', label: 'همه' },
];

export default function AdminVerifications() {
  const { adminRole, refresh } = useAuth();
  const { push } = useToast();
  const [filter, setFilter] = useState('under_review');
  const [rows, setRows] = useState<QueueRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<QueueRow | null>(null);
  const [identity, setIdentity] = useState<IdentityProfile | null>(null);
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [docBackUrl, setDocBackUrl] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [challenge, setChallenge] = useState<{ phrase: string; created_at: string; expires_at: string } | null>(null);
  const [history, setHistory] = useState<{ to_status: string; reason: string | null; created_at: string; actor_id: string | null }[]>([]);
  const [reason, setReason] = useState('');
  const [deciding, setDeciding] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminVerificationQueue(filter);
      setRows(data as unknown as QueueRow[]);
    } catch (err) {
      setRows([]);
      push({
        kind: 'error',
        title: 'بارگذاری صف بررسی ناموفق',
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [filter, push]);

  useEffect(() => {
    load();
  }, [load]);

  const openReview = async (row: QueueRow) => {
    setSelected(row);
    setReason('');
    setLoadingDetail(true);
    setIdentity(null);
    setDocUrl(null);
    setDocBackUrl(null);
    setVideoUrl(null);
    setChallenge(null);
    setHistory([]);
    try {
      const [identityRes, docsRes, videoRes, challengeRes, historyRes] = await Promise.all([
        supabase.from('identity_profiles').select('*').eq('user_id', row.user_id).maybeSingle(),
        supabase.from('verification_documents').select('*').eq('request_id', row.id).order('created_at'),
        supabase.from('verification_videos').select('*').eq('request_id', row.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('verification_challenges').select('phrase, created_at, expires_at').eq('request_id', row.id).order('created_at', { ascending: false }).limit(1).maybeSingle(),
        supabase.from('verification_history').select('to_status, reason, created_at, actor_id').eq('request_id', row.id).order('created_at', { ascending: false }),
      ]);
      setIdentity((identityRes.data as IdentityProfile) ?? null);
      setHistory((historyRes.data as never) ?? []);
      setChallenge((challengeRes.data as never) ?? null);

      const docs = (docsRes.data ?? []) as { storage_path: string; kind: string }[];
      for (const doc of docs) {
        const { data } = await supabase.storage.from(BUCKETS.identity).createSignedUrl(doc.storage_path, 300);
        if (data?.signedUrl) {
          if (doc.kind === 'back') setDocBackUrl(data.signedUrl);
          else setDocUrl(data.signedUrl);
        }
      }
      if (videoRes.data?.storage_path) {
        const { data } = await supabase.storage.from(BUCKETS.videos).createSignedUrl(videoRes.data.storage_path, 300);
        if (data?.signedUrl) setVideoUrl(data.signedUrl);
      }
    } catch (err) {
      push({ kind: 'error', title: 'بارگذاری جزئیات ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setLoadingDetail(false);
    }
  };

  const decide = async (decision: 'approved' | 'rejected' | 'resubmission_required') => {
    if (!selected) return;
    if (decision !== 'approved' && !reason.trim()) {
      push({ kind: 'error', title: 'دلیل الزامی است', description: 'برای رد یا درخواست ارسال مجدد، دلیل را بنویسید.' });
      return;
    }
    setDeciding(decision);
    try {
      await adminReview(selected.id, decision, reason.trim());
      push({
        kind: 'success',
        title: decision === 'approved' ? 'درخواست تأیید شد' : decision === 'rejected' ? 'درخواست رد شد' : 'ارسال مجدد درخواست شد',
        description: 'تصمیم در تاریخچه و سوابق حسابرسی ثبت شد.',
      });
      setSelected(null);
      await load();
      // Keep the reviewer's own header/status in sync when they reviewed themselves.
      await refresh();
    } catch (err) {
      push({ kind: 'error', title: 'ثبت تصمیم ناموفق', description: err instanceof Error ? err.message : undefined });
    } finally {
      setDeciding(null);
    }
  };

  const canDecide = adminRole === 'super_admin' || adminRole === 'verification_reviewer';
  const decided = selected ? ['approved', 'rejected', 'resubmission_required'].includes(selected.status) : false;

  return (
    <div>
      <PageHeader
        title="احراز هویت"
        description="درخواست‌های ارسال‌شده را بررسی کنید. تصمیم شما همراه با دلیل و زمان در تاریخچه ثبت می‌شود."
        actions={<Badge tone="warning">{rows.filter((r) => ['submitted', 'under_review'].includes(r.status)).length} در انتظار</Badge>}
      />

      <Tabs tabs={FILTERS} value={filter} onChange={setFilter} className="mb-4" size="sm" />

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Spinner />
        </div>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState icon={ShieldCheck} title="درخواستی نیست" description="با این فیلتر درخواستی پیدا نشد." />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] text-ink-muted">
                  <th className="px-4 py-2.5 font-medium">کاربر</th>
                  <th className="px-4 py-2.5 font-medium">شماره پیگیری</th>
                  <th className="px-4 py-2.5 font-medium">تاریخ ارسال</th>
                  <th className="px-4 py-2.5 font-medium">وضعیت</th>
                  <th className="px-4 py-2.5 font-medium">اقدام</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5">
                      <p className="text-[12px] text-ink">
                        {[row.profiles?.first_name, row.profiles?.last_name].filter(Boolean).join(' ') || 'بدون نام'}
                      </p>
                      <p className="text-[10px] text-ink-muted" dir="ltr">{row.profiles?.email}</p>
                    </td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-secondary num" dir="ltr">{row.reference_code}</td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-muted">{row.submitted_at ? faDate(row.submitted_at) : '—'}</td>
                    <td className="px-4 py-2.5"><VerificationStatusBadge status={row.status as never} /></td>
                    <td className="px-4 py-2.5">
                      <Button size="sm" variant="secondary" onClick={() => openReview(row)}>
                        بررسی
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="بررسی درخواست احراز هویت"
        description={selected ? `${selected.profiles?.email ?? ''} — ${selected.reference_code}` : ''}
        size="lg"
        footer={
          canDecide ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button
                size="sm"
                variant="outline"
                loading={deciding === 'resubmission_required'}
                disabled={Boolean(deciding)}
                leftIcon={<Clock className="size-3.5" />}
                onClick={() => decide('resubmission_required')}
              >
                درخواست ارسال مجدد
              </Button>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  loading={deciding === 'rejected'}
                  disabled={Boolean(deciding)}
                  leftIcon={<XCircle className="size-3.5" />}
                  onClick={() => decide('rejected')}
                >
                  رد درخواست
                </Button>
                <Button
                  size="sm"
                  loading={deciding === 'approved'}
                  disabled={Boolean(deciding)}
                  leftIcon={<CheckCircle2 className="size-3.5" />}
                  onClick={() => decide('approved')}
                >
                  تأیید هویت
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-2xs text-ink-muted">نقش شما اجازه ثبت تصمیم ندارد.</p>
          )
        }
      >
        {loadingDetail ? (
          <div className="flex h-40 items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <div className="space-y-4">
            {decided && (
              <Callout tone="info" title="این درخواست قبلاً بررسی شده است">
                وضعیت فعلی: {selected?.status}
                {selected?.decision_reason ? ` — دلیل: ${selected.decision_reason}` : ''}
              </Callout>
            )}

            <div>
              <h3 className="mb-2 font-display text-[13px] font-bold text-ink">اطلاعات هویتی</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {[
                  ['نام حقوقی', [identity?.legal_first_name, identity?.legal_last_name].filter(Boolean).join(' ')],
                  ['تاریخ تولد', identity?.birth_date ? faDate(identity.birth_date) : '—'],
                  ['کد ملی', identity?.national_id ?? '—'],
                  ['نوع مدرک', identity?.id_type === 'passport' ? 'گذرنامه' : identity?.id_type === 'other' ? 'سایر' : 'کارت ملی'],
                  ['شماره مدرک', identity?.id_number ?? '—'],
                  ['موبایل', identity?.phone ?? '—'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-1.5">
                    <p className="text-[9px] text-ink-muted">{k}</p>
                    <p className="text-[11px] text-ink">{v || '—'}</p>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-2 font-display text-[13px] font-bold text-ink">مدرک شناسایی</h3>
              {docUrl ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  <a href={docUrl} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-xl border border-white/10">
                    <img src={docUrl} alt="روی مدرک" className="max-h-52 w-full object-cover" />
                    <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] text-white">روی مدرک</span>
                  </a>
                  {docBackUrl && (
                    <a href={docBackUrl} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-xl border border-white/10">
                      <img src={docBackUrl} alt="پشت مدرک" className="max-h-52 w-full object-cover" />
                      <span className="absolute bottom-1 left-1 rounded bg-black/70 px-1.5 py-0.5 text-[9px] text-white">پشت مدرک</span>
                    </a>
                  )}
                </div>
              ) : (
                <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-2xs text-ink-muted">
                  مدرکی بارگذاری نشده یا لینک امن قابل ساخت نیست.
                </p>
              )}
              <p className="mt-1.5 text-[9px] text-ink-muted">لینک‌های امضاشده پس از ۵ دقیقه منقضی می‌شوند.</p>
            </div>

            <div>
              <h3 className="mb-2 font-display text-[13px] font-bold text-ink">ویدیوی تأیید</h3>
              {videoUrl ? (
                <video src={videoUrl} controls className="aspect-video w-full rounded-xl border border-white/10 bg-black" />
              ) : (
                <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-2xs text-ink-muted">
                  ویدیویی برای این درخواست یافت نشد.
                </p>
              )}
            </div>

            {challenge && (
              <div className="rounded-xl border border-accent/20 bg-accent/[0.06] p-3">
                <p className="text-[10px] text-accent-soft">عبارت یک‌بارمصرف این درخواست</p>
                <p className="mt-1 font-display text-[13px] font-bold text-ink">{challenge.phrase}</p>
                <p className="mt-1 text-[9px] text-ink-muted">ایجاد: {faDateTime(challenge.created_at)} · انقضا: {faDateTime(challenge.expires_at)}</p>
              </div>
            )}

            <div>
              <h3 className="mb-2 font-display text-[13px] font-bold text-ink">تاریخچه بررسی</h3>
              {history.length === 0 ? (
                <p className="text-2xs text-ink-muted">تاریخچه‌ای ثبت نشده است.</p>
              ) : (
                <ul className="space-y-1.5">
                  {history.map((h, i) => (
                    <li key={i} className="flex items-start justify-between gap-2 text-[10px]">
                      <span className="text-ink-secondary">{h.to_status}</span>
                      <span className="text-ink-muted">{faDateTime(h.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {canDecide && !decided && (
              <Field label="دلیل تصمیم (برای رد یا ارسال مجدد الزامی است)">
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="توضیح شفاف برای کاربر…" />
              </Field>
            )}

            <Callout tone="neutral" icon={<ShieldCheck className="size-4" />}>
              مدارک هویتی نباید دانلود، بازنشر یا خارج از فرآیند بررسی استفاده شوند. دسترسی شما در سوابق حسابرسی ثبت می‌شود.
            </Callout>
          </div>
        )}
      </Modal>
    </div>
  );
}
