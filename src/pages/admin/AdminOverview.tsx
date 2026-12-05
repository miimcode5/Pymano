import { Activity, CheckCircle2, Clock, FileText, ShieldAlert, ShieldCheck, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, SectionHeading, SkeletonRows, StatCard, StatusBadge } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faNum, relative } from '../../lib/format'
import type { AdminStats, AuditLog, VerificationRequest } from '../../lib/types'

export default function AdminOverview() {
  const { backend } = useApp()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [queue, setQueue] = useState<VerificationRequest[]>([])
  const [logs, setLogs] = useState<AuditLog[]>([])

  useEffect(() => {
    let alive = true
    Promise.all([backend.adminStats(), backend.verifications(), backend.auditLogs()])
      .then(([s, v, l]) => {
        if (!alive) return
        setStats(s)
        setQueue(v.filter((r) => ['submitted', 'under_review'].includes(r.status)).slice(0, 5))
        setLogs(l.slice(0, 6))
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [backend])

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="پنل مدیریت" title="نمای کلی سامانه" description="آمار زنده از کاربران، قراردادها و درخواست‌های احراز هویت." />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="کاربران" value={stats ? faNum(stats.users) : '—'} icon={Users} tone="neutral" />
        <StatCard label="در انتظار بررسی" value={stats ? faNum(stats.pending_verifications) : '—'} icon={Clock} tone="warn" />
        <StatCard label="تأییدشده" value={stats ? faNum(stats.approved_verifications) : '—'} icon={ShieldCheck} tone="ok" />
        <StatCard label="ردشده / ارسال مجدد" value={stats ? faNum(stats.rejected_verifications) : '—'} icon={ShieldAlert} tone="danger" />
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="کل قراردادها" value={stats ? faNum(stats.contracts) : '—'} icon={FileText} tone="neutral" />
        <StatCard label="آماده تأیید نهایی" value={stats ? faNum(stats.awaiting_approval) : '—'} icon={Clock} tone="pending" />
        <StatCard label="تکمیل‌شده" value={stats ? faNum(stats.completed) : '—'} icon={CheckCircle2} tone="ok" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-medium">صف بررسی احراز هویت</p>
            <Link to="/admin/verifications" className="text-[11.5px] text-accent hover:underline">همه درخواست‌ها</Link>
          </div>
          {queue.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="صف بررسی خالی است" description="در حال حاضر درخواست در انتظاری وجود ندارد." />
          ) : (
            <div className="space-y-2">
              {queue.map((r) => (
                <Link key={r.id} to={`/admin/verifications/${r.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3 hover:border-accent/25">
                  <div className="min-w-0">
                    <p className="truncate text-[12.5px] font-medium">{r.user_name}</p>
                    <p className="text-[11px] text-muted">{r.reference} · {relative(r.submitted_at)}</p>
                  </div>
                  <StatusBadge status={r.status} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <p className="flex items-center gap-1.5 text-[13px] font-medium"><Activity className="size-4 text-accent" /> رویدادهای اخیر</p>
            <Link to="/admin/audit-logs" className="text-[11.5px] text-accent hover:underline">گزارش کامل</Link>
          </div>
          {logs.length === 0 ? (
            <SkeletonRows rows={3} />
          ) : (
            <ul className="space-y-2">
              {logs.map((log) => (
                <li key={log.id} className="rounded-xl bg-white/[0.02] px-3 py-2">
                  <p className="flex items-center justify-between text-[11.5px]">
                    <span className="font-mono text-[10.5px] text-ink-2">{log.action}</span>
                    <span className="text-muted">{relative(log.created_at)}</span>
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">{log.actor_name} · {log.entity}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="flex flex-wrap gap-2">
        <Badge tone="ok">RLS فعال روی جداول</Badge>
        <Badge>تصمیم‌های احراز هویت فقط از Edge Function</Badge>
        <Badge>لینک مشاهده مدارک ۱۰ دقیقه‌ای</Badge>
      </div>
    </div>
  )
}
