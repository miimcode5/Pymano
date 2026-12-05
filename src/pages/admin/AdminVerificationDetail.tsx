import { ArrowRight, Check, Eye, FileText, MessageSquareWarning, ShieldCheck, Video, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge, Button, Card, ErrorNote, InfoNote, Modal, Spinner, StatusBadge, Textarea } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDateTime, duration } from '../../lib/format'
import type { IdentityProfile, VerificationRequest, VerificationStatus } from '../../lib/types'

export default function AdminVerificationDetail() {
  const { id = '' } = useParams()
  const { backend, toast } = useApp()
  const [request, setRequest] = useState<VerificationRequest | null>(null)
  const [identity, setIdentity] = useState<IdentityProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [decision, setDecision] = useState<VerificationStatus | null>(null)
  const [reason, setReason] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [docs, setDocs] = useState<{ label: string; url: string | null }[]>([])
  const [videoUrl, setVideoUrl] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const r = await backend.verification(id)
      setRequest(r)
      if (r) {
        setIdentity(await backend.identityOf(r.user_id))
        const resolved = await Promise.all(
          r.documents.map(async (d) => ({ label: d.kind === 'national_id_front' ? 'روی کارت ملی' : d.kind === 'national_id_back' ? 'پشت کارت ملی' : 'پاسپورت', url: await backend.fileUrl(d.path) })),
        )
        setDocs(resolved)
        setVideoUrl(r.video ? await backend.fileUrl(r.video.path) : null)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }, [backend, id])

  useEffect(() => {
    void load()
  }, [load])

  const submitDecision = async () => {
    if (!decision) return
    setWorking(true)
    setError('')
    try {
      await backend.reviewVerification(id, decision, reason.trim())
      toast('تصمیم ثبت و به کاربر اطلاع داده شد.', 'ok')
      setDecision(null)
      setReason('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت تصمیم ناموفق بود.')
    } finally {
      setWorking(false)
    }
  }

  if (loading) return <Spinner label="در حال بارگذاری پرونده…" />
  if (!request) return <Card><p className="text-[13px]">درخواست یافت نشد.</p></Card>

  const pending = ['submitted', 'under_review'].includes(request.status)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/admin/verifications" className="inline-flex items-center gap-1 text-[11.5px] text-muted hover:text-ink-2">
            <ArrowRight className="size-3.5" /> بازگشت به صف بررسی
          </Link>
          <h1 className="mt-2 text-xl font-bold">پرونده {request.reference}</h1>
          <p className="mt-1 text-[11.5px] text-muted">
            {request.user_name} · <span dir="ltr">{request.user_email}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={request.status} />
          {pending ? (
            <>
              <Button size="sm" icon={Check} onClick={() => setDecision('approved')}>تأیید</Button>
              <Button size="sm" variant="danger" icon={X} onClick={() => setDecision('rejected')}>رد</Button>
              <Button size="sm" variant="secondary" icon={MessageSquareWarning} onClick={() => setDecision('resubmission_required')}>ارسال مجدد</Button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <Card>
            <p className="mb-3 flex items-center gap-1.5 text-[13px] font-medium"><FileText className="size-4 text-accent" /> مدارک شناسایی</p>
            {docs.length === 0 ? (
              <InfoNote tone="warn">مدرکی برای این درخواست ثبت نشده است.</InfoNote>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {docs.map((doc) => (
                  <div key={doc.label} className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
                    {doc.url ? (
                      <a href={doc.url} target="_blank" rel="noreferrer" className="block">
                        <img src={doc.url} alt={doc.label} className="h-44 w-full object-contain" />
                      </a>
                    ) : (
                      <div className="flex h-44 items-center justify-center text-[11px] text-muted">دسترسی به فایل ممکن نیست</div>
                    )}
                    <div className="flex items-center justify-between border-t border-white/[0.07] px-3 py-2">
                      <span className="text-[11px] text-ink-2">{doc.label}</span>
                      {doc.url ? (
                        <a href={doc.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10.5px] text-accent">
                          <Eye className="size-3" /> مشاهده کامل
                        </a>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="mt-2 text-[10px] text-muted">لینک‌های مشاهده، امضاشده و کوتاه‌مدت هستند و پس از ۱۰ دقیقه منقضی می‌شوند.</p>
          </Card>

          <Card>
            <p className="mb-3 flex items-center gap-1.5 text-[13px] font-medium"><Video className="size-4 text-accent" /> ویدیوی احراز هویت</p>
            {videoUrl ? (
              <video src={videoUrl} controls className="max-h-[360px] w-full rounded-2xl border border-white/10 bg-black" />
            ) : (
              <InfoNote tone="warn">ویدیویی برای این درخواست در دسترس نیست.</InfoNote>
            )}
            <div className="mt-2 flex flex-wrap gap-2 text-[10.5px] text-muted">
              <span>مدت: {request.video ? duration(request.video.duration_ms) : '—'}</span>
              <span>·</span>
              <span>نوع: {request.video?.mime ?? '—'}</span>
              <span>·</span>
              <span>حجم: {request.video ? Math.round(request.video.size / 1024) : 0} KB</span>
            </div>
          </Card>

          <Card>
            <p className="mb-3 text-[13px] font-medium">تاریخچه بررسی</p>
            <ol className="space-y-3">
              {[...request.history].reverse().map((event, i) => (
                <li key={`${event.at}-${i}`} className="flex gap-3">
                  <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/[0.15] text-[9px] text-muted">{i + 1}</span>
                  <div>
                    <StatusBadge status={event.status} />
                    <p className="mt-1 text-[10.5px] text-muted">{faDateTime(event.at)} {event.by ? `· ${event.by}` : ''}</p>
                    {event.reason ? <p className="mt-1 text-[11px] leading-6 text-ink-2">{event.reason}</p> : null}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <p className="mb-3 text-[13px] font-medium">اطلاعات هویتی</p>
            {identity ? (
              <div className="space-y-2 text-[11.5px]">
                {[
                  ['نام حقوقی', identity.legal_name],
                  ['کد ملی', identity.national_id],
                  ['تاریخ تولد', identity.birth_date],
                  ['موبایل', identity.phone],
                  ['نشانی', identity.address],
                  ['کد پستی', identity.postal_code],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3 rounded-xl bg-white/[0.03] px-3 py-2">
                    <span className="shrink-0 text-muted">{label}</span>
                    <span className="text-left">{value || '—'}</span>
                  </div>
                ))}
              </div>
            ) : (
              <InfoNote tone="warn">اطلاعات هویتی یافت نشد.</InfoNote>
            )}
          </Card>

          <Card>
            <p className="mb-2 flex items-center gap-1.5 text-[13px] font-medium"><ShieldCheck className="size-4 text-ok" /> عبارت چالش</p>
            <p className="rounded-xl border border-accent/25 bg-accent/[0.07] p-3 font-display text-[14px] font-bold leading-relaxed">{request.challenge}</p>
            <p className="mt-2 text-[10.5px] text-muted">انقضا: {faDateTime(request.challenge_expires_at)}</p>
            <div className="mt-3 space-y-1.5 text-[10.5px] text-muted">
              <p>ارسال: {faDateTime(request.submitted_at)}</p>
              <p>بررسی: {request.reviewed_at ? faDateTime(request.reviewed_at) : '—'}</p>
              <p>بررسی‌کننده: {request.reviewer_name ?? '—'}</p>
            </div>
          </Card>

          {request.decision_reason ? (
            <Card>
              <p className="mb-2 text-[13px] font-medium">دلیل تصمیم قبلی</p>
              <p className="text-[11.5px] leading-6 text-ink-2">{request.decision_reason}</p>
            </Card>
          ) : null}

          <Card>
            <p className="text-[12px] font-medium">راهنمای تصمیم</p>
            <ul className="mt-2 space-y-1.5 text-[10.5px] leading-5 text-muted">
              <li>• تطابق نام و کد ملی با مدرک و اطلاعات پروفایل.</li>
              <li>• خوانا بودن مدرک و نبود آثار دستکاری.</li>
              <li>• تطابق چهره ویدیو با تصویر مدرک (ارزیابی انسانی).</li>
              <li>• خواندن کامل عبارت چالش در ویدیو.</li>
              <li>• برای رد یا ارسال مجدد، دلیل روشن و قابل فهم الزامی است.</li>
            </ul>
          </Card>
        </div>
      </div>

      <Modal
        open={decision !== null}
        onClose={() => { setDecision(null); setReason('') }}
        title={decision === 'approved' ? 'تأیید احراز هویت' : decision === 'rejected' ? 'رد درخواست' : 'درخواست ارسال مجدد'}
        description={
          decision === 'approved'
            ? 'با تأیید، کاربر می‌تواند طرف دوم را دعوت کند و به مرحله تأیید نهایی برسد.'
            : 'دلیل ثبت‌شده برای کاربر نمایش داده می‌شود؛ آن را روشن و محترمانه بنویسید.'
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => { setDecision(null); setReason('') }}>انصراف</Button>
            <Button
              variant={decision === 'approved' ? 'primary' : 'danger'}
              loading={working}
              onClick={submitDecision}
            >
              ثبت تصمیم
            </Button>
          </>
        }
      >
        {decision === 'approved' ? (
          <InfoNote>تصمیم تأیید، با شناسه کارشناس و زمان سرور ثبت می‌شود.</InfoNote>
        ) : (
          <div className="space-y-3">
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثلاً: تصویر پشت کارت ملی خوانا نیست؛ لطفاً در نور کافی مجدداً بارگذاری کنید." />
            <p className="text-[10.5px] text-muted">حداقل ۸ نویسه. این متن برای کاربر نمایش داده می‌شود.</p>
          </div>
        )}
        <div className="mt-3 flex items-center gap-2">
          <Badge>{request.reference}</Badge>
          <Badge tone="neutral">{request.user_name}</Badge>
        </div>
      </Modal>
    </div>
  )
}
