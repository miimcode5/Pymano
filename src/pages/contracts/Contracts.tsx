import { ChevronLeft, FileText, Filter, PlusCircle, Search, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge, Button, Card, EmptyState, ErrorNote, Input, SectionHeading, SkeletonRows, StatusBadge, Tabs } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faNum, money, relative } from '../../lib/format'
import { templateTitles } from '../../lib/templates'
import type { Contract } from '../../lib/types'

const TITLES = templateTitles()

type Filter = 'all' | 'active' | 'draft' | 'awaiting' | 'completed'

export default function Contracts() {
  const { backend, toast } = useApp()
  const [rows, setRows] = useState<Contract[] | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')

  const load = () => {
    backend
      .contracts()
      .then(setRows)
      .catch((err) => {
        setRows([])
        setError(err instanceof Error ? err.message : 'بارگذاری ناموفق بود.')
      })
  }

  useEffect(load, [backend])

  const filtered = useMemo(() => {
    let list = rows ?? []
    if (filter === 'active') list = list.filter((c) => !['completed', 'cancelled', 'draft'].includes(c.status))
    if (filter === 'draft') list = list.filter((c) => c.status === 'draft')
    if (filter === 'awaiting') list = list.filter((c) => ['awaiting_second_party', 'awaiting_approval', 'partially_approved'].includes(c.status))
    if (filter === 'completed') list = list.filter((c) => c.status === 'completed')
    if (query.trim()) {
      const q = query.trim().toLowerCase()
      list = list.filter(
        (c) => c.title.toLowerCase().includes(q) || c.reference.toLowerCase().includes(q) || (c.data.parties.second.name ?? '').toLowerCase().includes(q),
      )
    }
    return list
  }, [rows, filter, query])

  const removeDraft = async (id: string) => {
    try {
      await backend.deleteContract(id)
      toast('پیش‌نویس حذف شد.', 'ok')
      load()
    } catch (err) {
      toast(err instanceof Error ? err.message : 'حذف ناموفق بود.', 'error')
    }
  }

  return (
    <div className="space-y-5">
      <SectionHeading
        eyebrow="مدیریت قراردادها"
        title="قراردادهای من"
        description="همه قراردادها با شماره یکتا، وضعیت و آخرین تغییرات."
        action={
          <Link to="/contracts/new">
            <Button icon={PlusCircle} size="sm">
              قرارداد جدید
            </Button>
          </Link>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس عنوان، شماره یا طرف دوم…" className="pr-10" />
        </div>
        <div className="flex items-center gap-2 text-[12px] text-muted">
          <Filter className="size-4" />
          {rows ? `${faNum(filtered.length)} قرارداد` : 'در حال بارگذاری'}
        </div>
      </div>

      <Tabs
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: 'all', label: 'همه', count: rows?.length },
          { id: 'active', label: 'فعال' },
          { id: 'draft', label: 'پیش‌نویس' },
          { id: 'awaiting', label: 'در انتظار اقدام' },
          { id: 'completed', label: 'تکمیل‌شده' },
        ]}
      />

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      {rows === null ? (
        <SkeletonRows rows={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="قراردادی مطابق این فیلتر یافت نشد"
          description="می‌توانید فیلتر را تغییر دهید یا قرارداد جدیدی بسازید."
          action={
            <Link to="/contracts/new">
              <Button icon={PlusCircle}>ساخت قرارداد</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((c) => (
            <Card key={c.id} className="p-4 transition-colors hover:border-white/[0.15]">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={c.status} />
                    <Badge>{TITLES[c.template_slug] ?? c.template_slug}</Badge>
                    {c.status === 'draft' ? <Badge tone="warn">ذخیره خودکار</Badge> : null}
                  </div>
                  <Link to={`/contracts/${c.id}`} className="mt-2 block hover:text-accent">
                    <h3 className="truncate text-[14.5px] font-bold">{c.title}</h3>
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                    <span className="font-mono">{c.reference}</span>
                    <span>·</span>
                    <span>طرف دوم: {c.data.parties.second.name || 'دعوت نشده'}</span>
                    <span>·</span>
                    <span>{money(c.data.financial.amount, c.data.financial.currency)}</span>
                    <span>·</span>
                    <span>آخرین تغییر {relative(c.updated_at)}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {c.status === 'draft' ? (
                    <>
                      <Link to={`/contracts/new?draft=${c.id}`}>
                        <Button size="sm" variant="secondary">
                          ادامه ساخت
                        </Button>
                      </Link>
                      <Button size="sm" variant="ghost" aria-label="حذف پیش‌نویس" onClick={() => removeDraft(c.id)}>
                        <Trash2 className="size-4 text-danger" />
                      </Button>
                    </>
                  ) : c.status === 'completed' ? (
                    <Link to={`/contracts/${c.id}/review`}>
                      <Button size="sm" variant="secondary">
                        مشاهده سند
                        <ChevronLeft className="size-3.5" />
                      </Button>
                    </Link>
                  ) : (
                    <Link to={`/contracts/${c.id}`}>
                      <Button size="sm" variant="secondary">
                        مدیریت
                        <ChevronLeft className="size-3.5" />
                      </Button>
                    </Link>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
