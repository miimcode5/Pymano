import { ChevronLeft, Filter, Search, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, Card, EmptyState, Input, SectionHeading, SkeletonRows, StatusBadge, Tabs } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDateTime, relative } from '../../lib/format'
import type { VerificationStatus } from '../../lib/types'
import type { VerificationRequest } from '../../lib/types'

type FilterKey = 'queue' | 'approved' | 'rejected' | 'all'

export default function AdminVerifications() {
  const { backend } = useApp()
  const [rows, setRows] = useState<VerificationRequest[] | null>(null)
  const [filter, setFilter] = useState<FilterKey>('queue')
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    backend
      .verifications()
      .then((data) => alive && setRows(data))
      .catch(() => alive && setRows([]))
    return () => {
      alive = false
    }
  }, [backend])

  const filtered = useMemo(() => {
    let list = rows ?? []
    const groups: Record<FilterKey, VerificationStatus[]> = {
      queue: ['submitted', 'under_review'],
      approved: ['approved'],
      rejected: ['rejected', 'resubmission_required'],
      all: [],
    }
    if (groups[filter].length > 0) list = list.filter((r) => groups[filter].includes(r.status))
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter((r) => r.user_name.toLowerCase().includes(q) || r.reference.toLowerCase().includes(q) || r.user_email.toLowerCase().includes(q))
    }
    return list
  }, [rows, filter, query])

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="مدیریت احراز هویت"
        title="درخواست‌های احراز هویت"
        description="بررسی مدارک، ویدیو و عبارت چالش؛ تصمیم نهایی با کارشناس انسانی است."
        action={<Button variant="secondary" size="sm" onClick={() => window.location.reload()}>به‌روزرسانی</Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس نام، ایمیل یا کد پیگیری…" className="pr-10" />
        </div>
        <span className="flex items-center gap-1.5 text-[12px] text-muted"><Filter className="size-4" /> {filtered.length} درخواست</span>
      </div>

      <Tabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'queue', label: 'صف بررسی' },
          { id: 'approved', label: 'تأییدشده' },
          { id: 'rejected', label: 'ردشده' },
          { id: 'all', label: 'همه', count: rows?.length },
        ]}
      />

      {rows === null ? (
        <SkeletonRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={ShieldCheck} title="درخواستی در این فیلتر نیست" description="با ورود درخواست جدید، در این جدول نمایش داده می‌شود." />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="scroll-x">
            <table className="w-full min-w-[720px] text-[12.5px]">
              <thead className="bg-white/[0.03] text-[11px] text-muted">
                <tr>
                  <th className="px-4 py-3 text-right font-medium">کاربر</th>
                  <th className="px-4 py-3 text-right font-medium">کد پیگیری</th>
                  <th className="px-4 py-3 text-right font-medium">زمان ارسال</th>
                  <th className="px-4 py-3 text-right font-medium">وضعیت</th>
                  <th className="px-4 py-3 text-right font-medium">بررسی‌کننده</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-medium">{r.user_name}</p>
                      <p className="text-[10.5px] text-muted" dir="ltr">{r.user_email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">{r.reference}</td>
                    <td className="px-4 py-3 text-[11px] text-muted">
                      {r.submitted_at ? faDateTime(r.submitted_at) : '—'}
                      <span className="block text-[10px]">{relative(r.submitted_at)}</span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-[11px] text-muted">{r.reviewer_name ?? '—'}</td>
                    <td className="px-4 py-3 text-left">
                      <Link to={`/admin/verifications/${r.id}`} className="inline-flex items-center gap-1 text-[11.5px] text-accent hover:underline">
                        بررسی <ChevronLeft className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
