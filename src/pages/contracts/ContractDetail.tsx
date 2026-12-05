import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileText,
  Link2,
  Mail,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ContractDocument } from '../../components/ContractDocument'
import {
  Badge,
  Button,
  Card,
  CopyButton,
  EmptyState,
  ErrorNote,
  Field,
  InfoNote,
  Input,
  SectionHeading,
  Spinner,
  StatusBadge,
} from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDate, faDateTime, money, relative } from '../../lib/format'
import { templateTitles } from '../../lib/templates'
import type { Contract, ContractInvitation, VerificationRequest } from '../../lib/types'

const TITLES = templateTitles()

export default function ContractDetail() {
  const { id = '' } = useParams()
  const { backend, user, toast, refresh } = useApp()
  const [contract, setContract] = useState<Contract | null>(null)
  const [verification, setVerification] = useState<VerificationRequest | null>(null)
  const [invitations, setInvitations] = useState<ContractInvitation[]>([])
  const [inviteEmail, setInviteEmail] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const c = await backend.contract(id)
      setContract(c)
      if (c) {
        setInviteEmail(c.data.parties.second.email)
        const [invs, ver] = await Promise.all([backend.invitations(c.id).catch(() => []), backend.myVerification().catch(() => null)])
        setInvitations(invs)
        setVerification(ver)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری قرارداد ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }, [backend, id])

  useEffect(() => {
    void load()
  }, [load])

  const createInvite = async () => {
    if (!contract) return
    setCreating(true)
    setError('')
    try {
      await backend.createInvitation(contract.id, inviteEmail)
      toast('دعوت‌نامه ساخته شد. لینک را برای طرف دوم بفرستید.', 'ok')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت دعوت‌نامه ناموفق بود.')
    } finally {
      setCreating(false)
    }
  }

  const revoke = async (inv: ContractInvitation) => {
    try {
      await backend.revokeInvitation(inv.id)
      toast('دعوت‌نامه لغو شد.', 'ok')
      await load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'لغو ناموفق بود.', 'error')
    }
  }

  if (loading) return <Spinner label="در حال بارگذاری قرارداد…" />

  if (!contract) {
    return (
      <EmptyState
        icon={FileText}
        title="قرارداد یافت نشد"
        description="ممکن است حذف شده باشد یا دسترسی به آن برای شما مجاز نباشد."
        action={
          <Link to="/contracts">
            <Button>بازگشت به قراردادها</Button>
          </Link>
        }
      />
    )
  }

  const isOwner = contract.owner_id === user?.profile.id
  const verified = verification?.status === 'approved'
  const inviteUrl = (token: string) => `${window.location.origin}${import.meta.env.BASE_URL}invite/${token}`
  const activeInvite = invitations.find((i) => !i.used_at && !i.revoked_at)

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={contract.status} />
            <Badge>{TITLES[contract.template_slug] ?? contract.template_slug}</Badge>
            <Badge tone="neutral">نسخه {contract.version}</Badge>
          </div>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">{contract.title}</h1>
          <p className="mt-1 text-[11.5px] text-muted">
            شماره سند <span className="font-mono">{contract.reference}</span> · آخرین تغییر {relative(contract.updated_at)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {contract.status === 'draft' ? (
            <Link to={`/contracts/new?draft=${contract.id}`}>
              <Button size="sm" icon={RefreshCw}>
                ادامه ساخت
              </Button>
            </Link>
          ) : null}
          <Link to={`/contracts/${contract.id}/review`}>
            <Button size="sm" variant="secondary" icon={FileText}>
              {contract.status === 'completed' ? 'سند و دانلود' : 'بازبینی و تأیید'}
            </Button>
          </Link>
        </div>
      </div>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      <div className="grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        <div className="space-y-4">
          {/* Progress timeline */}
          <Card>
            <p className="mb-4 text-[13px] font-medium">مسیر قرارداد</p>
            <ol className="space-y-3.5">
              {[
                { label: 'ساخت و ثبت پیش‌نویس', done: contract.status !== 'draft', to: `/contracts/new?draft=${contract.id}` },
                { label: 'احراز هویت طرف اول', done: verified, to: '/verification/status' },
                { label: 'دعوت و پیوستن طرف دوم', done: Boolean(contract.data.parties.second.user_id), to: '' },
                { label: 'احراز هویت طرف دوم', done: ['awaiting_approval', 'partially_approved', 'completed'].includes(contract.status), to: '' },
                { label: 'تأیید الکترونیکی هر دو طرف', done: contract.status === 'completed', to: `/contracts/${contract.id}/review` },
              ].map((row, i) => (
                <li key={row.label} className="flex items-start gap-3">
                  <span
                    className={
                      row.done
                        ? 'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-ok/15 text-ok'
                        : 'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/[0.15] text-[10px] text-muted'
                    }
                  >
                    {row.done ? <CheckCircle2 className="size-3" /> : i + 1}
                  </span>
                  <div>
                    <p className={row.done ? 'text-[12.5px] text-ink-2' : 'text-[12.5px] text-ink'}>{row.label}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          {/* Parties */}
          <Card>
            <p className="mb-3 text-[13px] font-medium">طرفین قرارداد</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(['first', 'second'] as const).map((role) => {
                const p = contract.data.parties[role]
                return (
                  <div key={role} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
                    <p className="text-[11px] text-muted">{role === 'first' ? 'طرف اول' : 'طرف دوم'}</p>
                    <p className="mt-1 text-[13px] font-medium">{p.name || 'در انتظار دعوت'}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{p.title}</p>
                    {p.email ? <p className="mt-1 text-[11px] text-muted" dir="ltr">{p.email}</p> : null}
                    <div className="mt-2">
                      {p.user_id ? <Badge tone="ok">عضو سامانه</Badge> : <Badge tone="warn">در انتظار پیوستن</Badge>}
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          {/* Financial summary */}
          <Card>
            <p className="mb-3 text-[13px] font-medium">خلاصه مالی</p>
            <div className="grid gap-2 text-[12.5px] sm:grid-cols-2">
              <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="text-muted">مبلغ کل</span>
                <span>{money(contract.data.financial.amount, contract.data.financial.currency)}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="text-muted">پیش‌پرداخت</span>
                <span>{money(contract.data.financial.deposit, contract.data.financial.currency)}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="text-muted">مهلت تحویل</span>
                <span>{contract.data.project.deadline ? faDate(contract.data.project.deadline) : '—'}</span>
              </div>
              <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                <span className="text-muted">تعداد بند</span>
                <span>{contract.data.clauses.filter((c) => c.enabled).length}</span>
              </div>
            </div>
          </Card>

          <ContractDocument contract={contract} />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {isOwner ? (
            <Card>
              <SectionHeading title="دعوت طرف دوم" description="پس از تأیید احراز هویت شما، لینک یک‌بارمصرف بسازید." />
              {!verified ? (
                <InfoNote tone="warn">
                  برای فعال شدن دعوت، ابتدا احراز هویت خود را تکمیل و تأیید کنید.{' '}
                  <Link to="/verification" className="text-accent underline">
                    ادامه احراز هویت
                  </Link>
                </InfoNote>
              ) : contract.data.parties.second.user_id ? (
                <InfoNote tone="ok">طرف دوم به این قرارداد پیوسته است.</InfoNote>
              ) : (
                <div className="space-y-3">
                  <Field label="ایمیل طرف دوم">
                    <Input dir="ltr" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                  </Field>
                  <Button className="w-full" icon={Mail} loading={creating} onClick={createInvite}>
                    ساخت لینک دعوت
                  </Button>

                  {activeInvite ? (
                    <div className="rounded-2xl border border-accent/25 bg-accent/[0.06] p-3">
                      <div className="mb-2 flex items-center gap-1.5 text-[11.5px] text-accent-2">
                        <Link2 className="size-3.5" />
                        لینک فعال (تا {faDate(activeInvite.expires_at)})
                      </div>
                      <p className="mb-2 break-all rounded-lg bg-black/40 p-2 font-mono text-[10.5px] text-ink-2" dir="ltr">
                        {inviteUrl(activeInvite.token)}
                      </p>
                      <div className="flex gap-2">
                        <CopyButton value={inviteUrl(activeInvite.token)} label="کپی لینک" />
                        <Button size="sm" variant="ghost" onClick={() => revoke(activeInvite)}>
                          <Ban className="size-3.5" /> لغو
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {invitations.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] text-muted">تاریخچه دعوت‌ها</p>
                      {invitations.map((inv) => (
                        <div key={inv.id} className="flex items-center justify-between rounded-xl bg-white/[0.03] px-2.5 py-2 text-[11px]">
                          <span dir="ltr" className="truncate text-ink-2">{inv.email}</span>
                          <span className="shrink-0 text-muted">
                            {inv.used_at ? 'استفاده‌شده' : inv.revoked_at ? 'لغوشده' : new Date(inv.expires_at).getTime() < Date.now() ? 'منقضی' : 'فعال'}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : null}
                  <InfoNote>
                    لینک دعوت یک‌بارمصرف است، به ایمیل مقصد محدود می‌شود و پس از ۱۴ روز منقضی می‌گردد.
                  </InfoNote>
                </div>
              )}
            </Card>
          ) : null}

          <Card>
            <p className="mb-3 text-[13px] font-medium">وضعیت احراز هویت من</p>
            {verification ? (
              <div className="space-y-2 text-[12px]">
                <StatusBadge status={verification.status} />
                <p className="text-muted">کد پیگیری: <span className="font-mono">{verification.reference}</span></p>
                <p className="text-muted">ارسال: {verification.submitted_at ? faDateTime(verification.submitted_at) : '—'}</p>
                {verification.decision_reason ? (
                  <p className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-[11.5px] leading-6">
                    {verification.decision_reason}
                  </p>
                ) : null}
                <Link to="/verification/status" className="btn-secondary btn-sm w-full">
                  جزئیات
                </Link>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-[12px] text-muted">هنوز درخواست احراز هویتی ثبت نکرده‌اید.</p>
                <Link to="/verification" className="btn-primary btn-sm w-full">
                  شروع احراز هویت
                </Link>
              </div>
            )}
          </Card>

          <Card>
            <p className="mb-3 text-[13px] font-medium">اقدام‌های سریع</p>
            <div className="space-y-2">
              <Link to={`/contracts/${contract.id}/print`} target="_blank" className="btn-secondary btn-sm w-full justify-start">
                <Download className="size-3.5" /> نسخه چاپی / PDF
              </Link>
              <Link to="/contracts" className="btn-ghost btn-sm w-full justify-start">
                <ArrowLeft className="size-3.5" /> بازگشت به فهرست
              </Link>
            </div>
            <div className="mt-4 space-y-1.5 text-[11px] text-muted">
              <p className="flex items-center gap-1.5"><Clock className="size-3.5" /> ایجاد: {faDateTime(contract.created_at)}</p>
              <p className="flex items-center gap-1.5"><Users className="size-3.5" /> مالک: {isOwner ? 'شما' : 'طرف مقابل'}</p>
              <p className="flex items-center gap-1.5"><ShieldCheck className="size-3.5" /> اثر انگشت: {contract.document_hash ? contract.document_hash.slice(0, 14) : '—'}</p>
              <p className="flex items-center gap-1.5"><Copy className="size-3.5" /> نسخه: {contract.version}</p>
            </div>
          </Card>
        </div>
      </div>

      <div className="flex items-center gap-2 text-[11px] text-muted">
        <ShieldCheck className="size-3.5" />
        نسخه‌های تأییدشده غیرقابل تغییرند؛ هر اصلاح نیازمند نسخه جدید و تأیید مجدد طرفین است.
        <button className="text-accent hover:underline" onClick={() => void refresh()}>
          به‌روزرسانی وضعیت
        </button>
      </div>
    </div>
  )
}
