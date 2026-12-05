import { ArrowLeft, ArrowRight, Clock, FileText, RefreshCw, ShieldCheck, UserCheck, Video } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, InfoNote, ProgressBar, Spinner, StatusBadge } from '../../components/ui'
import { useApp } from '../../lib/app'
import { VERIFICATION_STATUS_LABEL } from '../../lib/flow'
import { faDateTime, relative } from '../../lib/format'
import { resetDraft } from '../../lib/verificationDraft'
import type { VerificationRequest } from '../../lib/types'

const PROGRESS: Record<string, number> = {
  not_started: 5,
  profile_incomplete: 15,
  waiting_for_submission: 35,
  submitted: 60,
  under_review: 70,
  resubmission_required: 45,
  rejected: 25,
  approved: 100,
}

export default function VerificationStatus() {
  const { user, backend } = useApp()
  const [request, setRequest] = useState<VerificationRequest | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    backend
      .myVerification()
      .then((r) => alive && setRequest(r))
      .catch(() => undefined)
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [backend])

  if (loading) return <Spinner label="در حال دریافت وضعیت…" />

  const status = request?.status ?? user?.identity?.verification_status ?? 'not_started'
  const canResubmit = ['rejected', 'resubmission_required'].includes(status)

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-[12.5px] text-accent">احراز هویت</p>
        <h1 className="mt-1.5 text-2xl font-bold">وضعیت درخواست شما</h1>
        <p className="mt-2 text-[13.5px] leading-7 text-ink-2">
          نتیجه بررسی کارشناسان پیمانو در این صفحه نمایش داده می‌شود؛ با هر تغییر، اعلان دریافت می‌کنید.
        </p>
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11.5px] text-muted">وضعیت فعلی</p>
            <div className="mt-1.5">
              <StatusBadge status={status} />
            </div>
            {request ? (
              <p className="mt-2 text-[11.5px] text-muted">
                کد پیگیری: <span className="font-mono">{request.reference}</span>
              </p>
            ) : null}
          </div>
          <div className="w-full max-w-xs">
            <div className="mb-1.5 flex justify-between text-[11px] text-muted">
              <span>پیشرفت</span>
              <span>{PROGRESS[status] ?? 10}٪</span>
            </div>
            <ProgressBar value={PROGRESS[status] ?? 10} />
          </div>
        </div>

        {status === 'approved' ? (
          <div className="mt-4">
            <InfoNote tone="ok">
              احراز هویت شما با موفقیت تأیید شد. حالا باید طرف دوم قرارداد را دعوت کنید و پس از تأیید او، مرحله نهایی را
              انجام دهید.
            </InfoNote>
          </div>
        ) : null}

        {canResubmit && request?.decision_reason ? (
          <div className="mt-4 rounded-2xl border border-danger/25 bg-danger/[0.08] p-4">
            <p className="text-[12px] font-medium text-[#FFC3BF]">دلیل کارشناس</p>
            <p className="mt-1.5 text-[11.5px] leading-6 text-[#FFD9D6]">{request.decision_reason}</p>
            <p className="mt-2 text-[10.5px] text-[#FFB3AE]">
              بررسی‌کننده: {request.reviewer_name ?? 'کارشناس پیمانو'} · {relative(request.reviewed_at)}
            </p>
          </div>
        ) : null}

        {request?.submitted_at ? (
          <div className="mt-4 grid gap-2 text-[11.5px] text-ink-2 sm:grid-cols-2">
            <p className="flex items-center gap-1.5"><Clock className="size-3.5 text-muted" /> ارسال: {faDateTime(request.submitted_at)}</p>
            <p className="flex items-center gap-1.5"><FileText className="size-3.5 text-muted" /> تعداد مدارک: {request.documents.length}</p>
            <p className="flex items-center gap-1.5"><Video className="size-3.5 text-muted" /> ویدیو: {request.video ? 'ثبت شده' : 'ثبت نشده'}</p>
            <p className="flex items-center gap-1.5"><UserCheck className="size-3.5 text-muted" /> بررسی‌کننده: {request.reviewer_name ?? 'در انتظار تخصیص'}</p>
          </div>
        ) : null}

        <div className="mt-5 flex flex-wrap gap-2">
          {canResubmit || status === 'not_started' ? (
            <Link to="/verification" onClick={() => resetDraft()}>
              <Button icon={RefreshCw}>{canResubmit ? 'ارسال مجدد مدارک' : 'شروع احراز هویت'}</Button>
            </Link>
          ) : null}
          {status === 'approved' ? (
            <Link to="/contracts">
              <Button icon={ArrowLeft}>ادامه در قراردادها</Button>
            </Link>
          ) : null}
          <Link to="/dashboard" className="btn-secondary">
            داشبورد
          </Link>
        </div>
      </Card>

      {/* Timeline */}
      <Card>
        <p className="mb-4 text-[13px] font-medium">تاریخچه درخواست</p>
        {request && request.history.length > 0 ? (
          <ol className="space-y-3.5">
            {[...request.history].reverse().map((event, i) => (
              <li key={`${event.at}-${i}`} className="flex gap-3">
                <span className="mt-1 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/[0.15] text-[9px] text-muted">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[12px]">{VERIFICATION_STATUS_LABEL[event.status] ?? event.status}</p>
                  <p className="text-[10.5px] text-muted">
                    {faDateTime(event.at)} {event.by ? `· ${event.by}` : ''}
                  </p>
                  {event.reason ? <p className="mt-1 text-[11px] leading-6 text-ink-2">{event.reason}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState icon={ShieldCheck} title="هنوز درخواستی ثبت نشده" description="با شروع احراز هویت، تاریخچه مراحل اینجا نمایش داده می‌شود." />
        )}
      </Card>

      <div className="flex items-center justify-between text-[11px] text-muted">
        <Link to="/verification" className="inline-flex items-center gap-1.5 hover:text-ink-2">
          <ArrowRight className="size-3.5" /> بازگشت به مقدمه احراز هویت
        </Link>
        <Badge>حفظ حریم خصوصی مدارک</Badge>
      </div>
    </div>
  )
}
