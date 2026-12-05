import { FileSignature, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ContractStatusBadge, EmptyState, PageHeader, Tabs } from '@/components/ui/display';
import { Badge, Button, Card, Input, Spinner } from '@/components/ui/primitives';
import { supabase } from '@/lib/supabase';
import type { Contract } from '@/lib/types';
import { faDate, faNum, formatMoney } from '@/lib/utils';

const FILTERS = [
  { key: 'all', label: 'همه' },
  { key: 'draft', label: 'پیش‌نویس' },
  { key: 'in_review', label: 'در حال بررسی' },
  { key: 'awaiting_second_party', label: 'منتظر طرف دوم' },
  { key: 'awaiting_signature', label: 'آماده تأیید' },
  { key: 'completed', label: 'تکمیل‌شده' },
];

export default function AdminContracts() {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    (async () => {
      setLoading(true);
      const { data } = await supabase
        .from('contracts')
        .select('*, contract_templates(title, slug)')
        .order('updated_at', { ascending: false })
        .limit(300);
      const list = (data as unknown as Contract[]) ?? [];
      setRows(list);
      const c: Record<string, number> = { all: list.length };
      list.forEach((r) => {
        c[r.status] = (c[r.status] ?? 0) + 1;
      });
      setCounts(c);
      setLoading(false);
    })();
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter((r) => {
        const matches = filter === 'all' || r.status === filter;
        const q = search.trim().toLowerCase();
        return matches && (!q || r.title.toLowerCase().includes(q) || r.reference_code.toLowerCase().includes(q));
      }),
    [rows, filter, search],
  );

  return (
    <div>
      <PageHeader title="قراردادها" description="همه قراردادهای پلتفرم با امکان بررسی وضعیت و سند." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs tabs={FILTERS.map((f) => ({ ...f, count: counts[f.key] ?? 0 }))} value={filter} onChange={setFilter} size="sm" />
        <div className="sm:w-64">
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جست‌وجو" icon={<Search className="size-4" />} />
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Spinner />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState icon={FileSignature} title="قراردادی یافت نشد" />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-right">
              <thead>
                <tr className="border-b border-white/[0.07] text-[10px] text-ink-muted">
                  <th className="px-4 py-2.5 font-medium">عنوان</th>
                  <th className="px-4 py-2.5 font-medium">شماره سند</th>
                  <th className="px-4 py-2.5 font-medium">قالب</th>
                  <th className="px-4 py-2.5 font-medium">مبلغ</th>
                  <th className="px-4 py-2.5 font-medium">وضعیت</th>
                  <th className="px-4 py-2.5 font-medium">به‌روزرسانی</th>
                  <th className="px-4 py-2.5 font-medium" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-b border-white/[0.04] last:border-0 hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 text-[12px] text-ink">{r.title}</td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-secondary num" dir="ltr">{r.reference_code}</td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-muted">{r.contract_templates?.title ?? '—'}</td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-secondary">{formatMoney(r.amount, r.currency)}</td>
                    <td className="px-4 py-2.5"><ContractStatusBadge status={r.status} /></td>
                    <td className="px-4 py-2.5 text-[10px] text-ink-muted">{faDate(r.updated_at)}</td>
                    <td className="px-4 py-2.5">
                      <Link to={`/contracts/${r.id}`}>
                        <Button size="sm" variant="ghost">مشاهده</Button>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <div className="mt-3 flex items-center gap-2 text-2xs text-ink-muted">
        <Badge tone="neutral">{faNum(filtered.length)} قرارداد</Badge>
        <span>دسترسی مدیران به مدارک هویتی محدود به درخواست‌های احراز هویت است.</span>
      </div>
    </div>
  );
}
