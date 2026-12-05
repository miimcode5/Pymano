import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FilePlus2,
  FileText,
  Files,
  Fingerprint,
  Inbox,
  PlusCircle,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PixelAvatar } from '../components/Avatar'
import { Button, Card, EmptyState, InfoNote, ProgressBar, SectionHeading, SkeletonRows, StatCard, StatusBadge } from '../components/ui'
import { useApp } from '../lib/app'
import { CONTRACT_STATUS_LABEL } from '../lib/flow'
import { faDate, faNum, money } from '../lib/format'
import type { Contract } from '../lib/types'

const VERIFICATION_PROGRESS: Record<string, number> = {
  not_started: 5,
  profile_incomplete: 15,
  waiting_for_submission: 35,
  submitted: 60,
  under_review: 70,
  resubmission_required: 45,
  rejected: 25,
  approved: 100,
}

export default function Dashboard() {
  const { user, backend } = useApp()
  const [contracts, setContracts] = useState<Contract[] | null>(null)

  useEffect(() => {
    let alive = true
    backend
      .contracts()
      .then((rows) => alive && setContracts(rows))
      .catch(() => alive && setContracts([]))
    return () => {
      alive = false
    }
  }, [backend])

  const stats = useMemo(() => {
    const list = contracts ?? []
    const count = (s: string) => list.filter((c) => c.status === s).length
    return {
      active: list.filter((c) => !['completed', 'cancelled', 'draft'].includes(c.status)).length,
      draft: count('draft'),
      second: count('awaiting_second_party'),
      approval: count('awaiting_approval') + count('partially_approved'),
      completed: count('completed'),
    }
  }, [contracts])

  const verification = user?.verification
  const vStatus = verification?.status ?? user?.identity?.verification_status ?? 'not_started'
  const progress = VERIFICATION_PROGRESS[vStatus] ?? 10
  const approved = vStatus === 'approved'

  return (
    <div className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <PixelAvatar seed={user?.profile.avatar_seed ?? 'peymano'} size={52} ring />
          <div>
            <p className="text-[12px] text-muted">{faDate(new Date().toISOString())}</p>
            <h1 className="mt-0.5 text-xl font-bold sm:text-2xl">
              سلام {user?.profile.first_name || 'کاربر'} عزیز
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/contracts/new">
            <Button icon={FilePlus2} size="sm">
              قرارداد جدید
            </Button>
          </Link>
          <Link to="/verification">
            <Button variant="secondary" size="sm" icon={ShieldCheck}>
              وضعیت احراز هویت
            </Button>
          </Link>
        </div>
      </div>

      {/* Verification card */}
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-brand-soft opacity-60" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl border border-accent/25 bg-accent/10 text-accent">
                {approved ? <ShieldCheck className="size-4" /> : vStatus === 'rejected' ? <ShieldAlert className="size-4" /> : <Fingerprint className="size-4" />}
              </span>
              <div>
                <p className="text-[13.5px] font-medium">احراز هویت</p>
                <p className="text-[11.5px] text-muted">
                  {approved
                    ? 'هویت شما تأیید شده است؛ می‌توانید طرف دوم را دعوت کنید.'
                    : 'برای باز شدن مرحله تأیید نهایی قرارداد، احراز هویت لازم است.'}
                </p>
              </div>
            </div>
            <div className="mt-4 max-w-md">
              <div className="mb-1.5 flex items-center justify-between text-[11.5px] text-muted">
                <span>پیشرفت</span>
                <span>{faNum(progress)}٪</span>
              </div>
              <ProgressBar value={progress} />
            </div>
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <StatusBadge status={vStatus} />
            <Link to={approved ? '/contracts' : '/verification'}>
              <Button variant="secondary" size="sm" icon={ArrowLeft}>
                {approved ? 'مشاهده قراردادها' : verification ? 'پیگیری وضعیت' : 'شروع احراز هویت'}
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="قراردادهای فعال" value={contracts ? faNum(stats.active) : '—'} icon={Files} tone="accent" />
        <StatCard label="پیش‌نویس‌ها" value={contracts ? faNum(stats.draft) : '—'} icon={FileText} tone="neutral" />
        <StatCard label="در انتظار طرف دوم" value={contracts ? faNum(stats.second) : '—'} icon={Users} tone="warn" />
        <StatCard label="آماده تأیید نهایی" value={contracts ? faNum(stats.approval) : '—'} icon={Clock} tone="pending" hint={contracts ? `تکمیل‌شده: ${faNum(stats.completed)}` : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.55fr_1fr]">
        {/* Contracts */}
        <div>
          <SectionHeading
            title="قراردادهای اخیر"
            description="آخرین قراردادهای شما و وضعیت هر یک"
            action={
              <Link to="/contracts" className="text-[12.5px] text-accent hover:underline">
                همه قراردادها
              </Link>
            }
          />
          {contracts === null ? (
            <SkeletonRows rows={3} />
          ) : contracts.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="هنوز قراردادی نساخته‌اید"
              description="با انتخاب یکی از قالب‌های تخصصی، اولین قرارداد خود را در چند دقیقه بسازید."
              action={
                <Link to="/contracts/new">
                  <Button icon={PlusCircle}>ساخت قرارداد</Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-2.5">
              {contracts.slice(0, 5).map((c) => (
                <Link
                  key={c.id}
                  to={`/contracts/${c.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#191613] p-3.5 transition-colors hover:border-accent/25 hover:bg-[#1d1915]"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-accent">
                    <FileText className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">{c.title}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">
                      {c.reference} · {money(c.data.financial.amount, c.data.financial.currency)}
                    </span>
                  </span>
                  <span className="hidden sm:block">
                    <StatusBadge status={c.status} />
                  </span>
                  <ChevronLeft className="size-4 shrink-0 text-white/20" />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Side column */}
        <div className="space-y-5">
          <div>
            <SectionHeading title="میان‌برهای سریع" />
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { to: '/contracts/new', label: 'قرارداد جدید', icon: FilePlus2 },
                { to: '/contracts', label: 'پیگیری پیش‌نویس', icon: FileText },
                { to: '/verification', label: 'تکمیل احراز هویت', icon: ShieldCheck },
                { to: '/profile', label: 'مدیریت پروفایل', icon: UserRound },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex flex-col gap-2 rounded-2xl border border-white/[0.07] bg-[#191613] p-3.5 text-[12.5px] text-ink-2 transition-colors hover:border-accent/25 hover:text-ink"
                >
                  <item.icon className="size-4 text-accent" />
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div>
            <SectionHeading title="وضعیت مراحل" />
            <div className="rounded-2xl border border-white/[0.07] bg-[#191613] p-4">
              <ul className="space-y-3">
                {[
                  { label: 'پروفایل هویتی', done: Boolean(user?.identity?.legal_name), to: '/onboarding/identity' },
                  { label: 'بارگذاری مدرک', done: Boolean(verification?.documents.length), to: '/verification/document' },
                  { label: 'ویدیوی احراز هویت', done: Boolean(verification?.video), to: '/verification/video' },
                  { label: 'تأیید کارشناس', done: approved, to: '/verification/status' },
                ].map((row) => (
                  <li key={row.label}>
                    <Link to={row.to} className="flex items-center gap-2.5 text-[12.5px]">
                      <span
                        className={
                          row.done
                            ? 'flex size-5 items-center justify-center rounded-full bg-ok/15 text-ok'
                            : 'flex size-5 items-center justify-center rounded-full border border-white/[0.15] text-muted'
                        }
                      >
                        {row.done ? <CheckCircle2 className="size-3" /> : <span className="block size-1.5 rounded-full bg-current" />}
                      </span>
                      <span className={row.done ? 'text-ink-2 line-through decoration-white/20' : 'text-ink'}>{row.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {!approved ? (
            <InfoNote tone="warn">
              تا زمان تأیید احراز هویت، مرحله نهایی قراردادها قفل است. بررسی معمولاً کمتر از ۲۴ ساعت کاری زمان می‌برد.
            </InfoNote>
          ) : (
            <InfoNote tone="ok">
              احراز هویت شما تأیید شده است. می‌توانید طرف دوم قرارداد را از صفحه قرارداد دعوت کنید.
            </InfoNote>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] text-muted">
        <Bell className="size-3.5" />
        وضعیت‌ها: {Object.values(CONTRACT_STATUS_LABEL).slice(0, 6).map((l) => l).join(' · ')}
      </div>
    </div>
  )
}
