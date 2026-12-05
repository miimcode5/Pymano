import { Activity, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Badge, Card, EmptyState, Input, SectionHeading, SkeletonRows } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDateTime } from '../../lib/format'
import type { AuditLog } from '../../lib/types'

export default function AdminAuditLogs() {
  const { backend } = useApp()
  const [rows, setRows] = useState<AuditLog[] | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    backend.auditLogs().then((data) => alive && setRows(data)).catch(() => alive && setRows([]))
    return () => { alive = false }
  }, [backend])

  const filtered = useMemo(() => {
    const list = rows ?? []
    if (!query.trim()) return list
    const q = query.trim().toLowerCase()
    return list.filter((l) => l.action.toLowerCase().includes(q) || l.actor_name.toLowerCase().includes(q) || l.entity.toLowerCase().includes(q))
  }, [rows, query])

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="گزارش رویدادها"
        title="گزارش حسابرسی"
        description="تمام اقدامات حساس (تصمیم احراز هویت، امضا، تغییر نقش) با شناسه کاربر و زمان ثبت می‌شود."
      />

      <div className="relative">
        <Search className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس اقدام، کاربر یا موجودیت…" className="pr-10" />
      </div>

      {rows === null ? (
        <SkeletonRows rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Activity} title="رویدادی ثبت نشده" description="با انجام اقدامات مدیریتی، گزارش اینجا کامل می‌شود." />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="scroll-x">
            <table className="w-full min-w-[720px] text-[12px]">
              <thead className="bg-white/[0.03] text-[11px] text-muted">
                <tr>
                  <th className="px-4 py-3 text-right font-medium">زمان</th>
                  <th className="px-4 py-3 text-right font-medium">کاربر</th>
                  <th className="px-4 py-3 text-right font-medium">اقدام</th>
                  <th className="px-4 py-3 text-right font-medium">موجودیت</th>
                  <th className="px-4 py-3 text-right font-medium">جزئیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 text-[10.5px] text-muted">{faDateTime(log.created_at)}</td>
                    <td className="px-4 py-2.5">{log.actor_name}</td>
                    <td className="px-4 py-2.5"><Badge>{log.action}</Badge></td>
                    <td className="px-4 py-2.5 font-mono text-[10.5px] text-ink-2">{log.entity}</td>
                    <td className="max-w-[240px] truncate px-4 py-2.5 text-[10.5px] text-muted">
                      {Object.keys(log.meta ?? {}).length > 0 ? JSON.stringify(log.meta) : '—'}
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
