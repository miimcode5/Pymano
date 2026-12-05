import { ChevronLeft, FileText, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Card, EmptyState, Input, SectionHeading, SkeletonRows, StatusBadge } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDateTime, money } from '../../lib/format'
import { templateTitles } from '../../lib/templates'
import type { Contract } from '../../lib/types'

const TITLES = templateTitles()

export default function AdminContracts() {
  const { backend } = useApp()
  const [rows, setRows] = useState<Contract[] | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    backend.allContracts().then((data) => alive && setRows(data)).catch(() => alive && setRows([]))
    return () => { alive = false }
  }, [backend])

  const filtered = useMemo(() => {
    const list = rows ?? []
    if (!query.trim()) return list
    const q = query.trim().toLowerCase()
    return list.filter((c) => c.reference.toLowerCase().includes(q) || c.title.toLowerCase().includes(q))
  }, [rows, query])

  return (
    <div className="space-y-5">
      <SectionHeading eyebrow="مدیریت قراردادها" title="همه قراردادها" description="پایش وضعیت قراردادها، تأییدهای نهایی و نسخه‌ها." />

      <div className="relative">
        <Search className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس شماره سند یا عنوان…" className="pr-10" />
      </div>

      {rows === null ? (
        <SkeletonRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="قراردادی یافت نشد" description="پس از ساخت قرارداد توسط کاربران، در این جدول نمایش داده می‌شود." />
      ) : (
        <Card className="overflow-hidden p-0">
          <div className="scroll-x">
            <table className="w-full min-w-[820px] text-[12.5px]">
              <thead className="bg-white/[0.03] text-[11px] text-muted">
                <tr>
                  <th className="px-4 py-3 text-right font-medium">عنوان</th>
                  <th className="px-4 py-3 text-right font-medium">شماره سند</th>
                  <th className="px-4 py-3 text-right font-medium">نوع</th>
                  <th className="px-4 py-3 text-right font-medium">مبلغ</th>
                  <th className="px-4 py-3 text-right font-medium">وضعیت</th>
                  <th className="px-4 py-3 text-right font-medium">آخرین تغییر</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="max-w-[220px] truncate font-medium">{c.title}</p>
                      <p className="text-[10.5px] text-muted">نسخه {c.version}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px]">{c.reference}</td>
                    <td className="px-4 py-3 text-[11px] text-ink-2">{TITLES[c.template_slug] ?? c.template_slug}</td>
                    <td className="px-4 py-3 text-[11px]">{money(c.data.financial.amount, c.data.financial.currency)}</td>
                    <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                    <td className="px-4 py-3 text-[10.5px] text-muted">{faDateTime(c.updated_at)}</td>
                    <td className="px-4 py-3 text-left">
                      <Link to={`/contracts/${c.id}`} className="inline-flex items-center gap-1 text-[11.5px] text-accent hover:underline">
                        مشاهده <ChevronLeft className="size-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="flex flex-wrap gap-2">
        <Badge>نسخه‌های تأییدشده غیرقابل ویرایش</Badge>
        <Badge>تغییر قالب، قراردادهای موجود را تغییر نمی‌دهد</Badge>
      </div>
    </div>
  )
}
