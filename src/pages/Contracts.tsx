import { FilePlus2, FileText, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ContractDocument } from '@/components/contract/ContractDocument';
import { Stagger, StaggerItem } from '@/components/motion';
import { ContractStatusBadge, EmptyState, PageHeader, Tabs } from '@/components/ui/display';
import { Modal } from '@/components/ui/feedback';
import { Button, Card, Input } from '@/components/ui/primitives';
import { getContractParties, getContractVersions, getContractSignatures, listContracts } from '@/lib/api';
import { CONTRACT_FILTERS, CONTRACT_STATUS } from '@/lib/constants';
import type { Contract, ContractPayload, ContractParty, ContractSignature } from '@/lib/types';
import { faDate, faNum, formatMoney } from '@/lib/utils';

type FilterKey = (typeof CONTRACT_FILTERS)[number]['key'];

export default function Contracts() {
  const [params, setParams] = useSearchParams();
  const initial = (params.get('filter') as FilterKey) || 'all';
  const [filter, setFilter] = useState<FilterKey>(CONTRACT_FILTERS.some((f) => f.key === initial) ? initial : 'all');
  const [search, setSearch] = useState('');
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<{
    contract: Contract;
    payload: ContractPayload;
    parties: ContractParty[];
    signatures: ContractSignature[];
    hash?: string;
  } | null>(null);

  useEffect(() => {
    listContracts()
      .then(setContracts)
      .catch(() => setContracts([]))
      .finally(() => setLoading(false));
  }, []);

  const counts = useMemo(() => {
    const base: Record<string, number> = { all: contracts.length };
    for (const c of contracts) base[c.status] = (base[c.status] ?? 0) + 1;
    base.in_review = (base.in_review ?? 0) + (base.awaiting_signature ?? 0);
    return base;
  }, [contracts]);

  const filtered = useMemo(() => {
    return contracts.filter((c) => {
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'in_review'
            ? c.status === 'in_review' || c.status === 'awaiting_signature'
            : c.status === filter;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.reference_code.toLowerCase().includes(q) ||
        (c.contract_templates?.title ?? '').toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [contracts, filter, search]);

  const openPreview = async (contract: Contract) => {
    const [versions, parties, signatures] = await Promise.all([
      getContractVersions(contract.id),
      getContractParties(contract.id),
      getContractSignatures(contract.id),
    ]);
    const current = versions.find((v) => v.version === contract.current_version) ?? versions[0];
    setPreview({
      contract,
      payload: current?.payload ?? {},
      parties,
      signatures,
      hash: current?.sha256 ?? undefined,
    });
  };

  return (
    <div>
      <PageHeader
        title="قراردادهای من"
        description="همه قراردادها در یک جا؛ وضعیت را پیگیری کنید، پیش‌نویس را ادامه دهید و سند نهایی را دریافت کنید."
        actions={
          <Link to="/contracts/new">
            <Button leftIcon={<FilePlus2 className="size-4" />}>ساخت قرارداد</Button>
          </Link>
        }
      />

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={CONTRACT_FILTERS.map((f) => ({ key: f.key as FilterKey, label: f.label, count: counts[f.key] ?? 0 }))}
          value={filter}
          onChange={(key) => {
            setFilter(key);
            const next = new URLSearchParams(params);
            if (key === 'all') next.delete('filter');
            else next.set('filter', key);
            setParams(next, { replace: true });
          }}
        />
        <div className="sm:w-64">
          <Input
            placeholder="جست‌وجو در عنوان یا شماره سند"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            icon={<Search className="size-4" />}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[132px] animate-pulse rounded-3xl bg-white/[0.03]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileText}
            title={contracts.length === 0 ? 'هنوز قراردادی ندارید' : 'نتیجه‌ای برای این فیلتر پیدا نشد'}
            description={
              contracts.length === 0
                ? 'یک قالب انتخاب کنید و در شش گام، قرارداد حرفه‌ای خود را بسازید.'
                : 'فیلتر یا عبارت جست‌وجو را تغییر دهید.'
            }
            action={
              contracts.length === 0 ? (
                <Link to="/contracts/new">
                  <Button leftIcon={<FilePlus2 className="size-4" />}>ساخت قرارداد</Button>
                </Link>
              ) : (
                <Button variant="secondary" onClick={() => { setFilter('all'); setSearch(''); }}>
                  حذف فیلترها
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <Stagger className="grid gap-3 md:grid-cols-2">
          {filtered.map((c) => (
            <StaggerItem key={c.id} className="h-full">
            <Card className="group flex h-full flex-col justify-between p-4 hover:border-white/[0.13]">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-display text-[15px] font-bold text-ink">{c.title}</p>
                    <p className="mt-1 text-[10px] text-ink-muted">
                      {c.contract_templates?.title ?? 'قرارداد سفارشی'} · نسخه {faNum(c.current_version)}
                    </p>
                  </div>
                  <ContractStatusBadge status={c.status} />
                </div>
                <p className="mt-2 line-clamp-2 text-[11px] leading-6 text-ink-muted">{CONTRACT_STATUS[c.status].description}</p>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-ink-muted">
                  <span className="num" dir="ltr">{c.reference_code}</span>
                  <span>ایجاد: {faDate(c.created_at)}</span>
                  {c.amount ? <span>{formatMoney(c.amount, c.currency)}</span> : null}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <Link to={`/contracts/${c.id}`} className="flex-1">
                  <Button size="sm" variant="secondary" fullWidth>
                    {c.status === 'draft' ? 'ادامه پیش‌نویس' : 'جزئیات قرارداد'}
                  </Button>
                </Link>
                <Button size="sm" variant="ghost" onClick={() => openPreview(c)}>
                  پیش‌نمایش
                </Button>
              </div>
            </Card>
            </StaggerItem>
          ))}
        </Stagger>
      )}

      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.contract.title ?? 'پیش‌نمایش'}
        description="نمای سند قرارداد — بدون اطلاعات هویتی"
        size="lg"
        footer={
          preview && (
            <Link to={`/contracts/${preview.contract.id}`}>
              <Button size="sm">باز کردن قرارداد</Button>
            </Link>
          )
        }
      >
        {preview && (
          <ContractDocument
            payload={preview.payload}
            signatureNames={{}}
            meta={{
              title: preview.contract.title,
              reference: preview.contract.reference_code,
              version: preview.contract.current_version,
              createdAt: preview.contract.created_at,
              statusLabel: CONTRACT_STATUS[preview.contract.status].label,
              hash: preview.hash,
              signatures: preview.signatures,
            }}
            compact
          />
        )}
      </Modal>
    </div>
  );
}
