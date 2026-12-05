import { Activity, CheckCircle2, Clock, FileSignature, FileText, ShieldCheck, UserCheck, Users, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, PageHeader, StatCard, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Card, Spinner } from '@/components/ui/primitives';
import { adminAuditLogs, adminStats, adminVerificationQueue } from '@/lib/api';
import { CONTRACT_STATUS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import type { Contract } from '@/lib/types';
import { faDate, faNum, relativeTime } from '@/lib/utils';

export default function AdminOverview() {
  const [stats, setStats] = useState<{
    users: number;
    contracts: number;
    pending_verifications: number;
    approved_verifications: number;
    rejected_verifications: number;
    awaiting_signature: number;
    completed: number;
  } | null>(null);
  const [queue, setQueue] = useState<{ id: string; reference_code: string; status: string; submitted_at: string | null; profiles?: { email?: string; first_name?: string; last_name?: string } }[]>([]);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [logs, setLogs] = useState<{ id: string; action: string; entity_type: string; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, q, l] = await Promise.all([adminStats(), adminVerificationQueue('under_review'), adminAuditLogs()]);
        setStats(s);
        setQueue(q as never);
        setLogs(l as never);
        const { data } = await supabase
          .from('contracts')
          .select('*, contract_templates(title)')
          .in('status', ['awaiting_signature', 'in_review', 'awaiting_second_party'])
          .order('updated_at', { ascending: false })
          .limit(6);
        setContracts((data as unknown as Contract[]) ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="نمای کلی"
        description="وضعیت کلی پلتفرم، صف بررسی احراز هویت و قراردادهای در جریان."
        actions={
          <Link to="/admin/verifications">
            <Button size="sm" leftIcon={<ShieldCheck className="size-3.5" />}>
              صف احراز هویت
            </Button>
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="کاربران" value={faNum(stats?.users ?? 0)} icon={Users} />
        <StatCard label="قراردادها" value={faNum(stats?.contracts ?? 0)} icon={FileText} />
        <StatCard label="در انتظار بررسی" value={faNum(stats?.pending_verifications ?? 0)} icon={Clock} tone="warning" />
        <StatCard label="تأیید شده" value={faNum(stats?.approved_verifications ?? 0)} icon={UserCheck} />
        <StatCard label="رد شده" value={faNum(stats?.rejected_verifications ?? 0)} icon={XCircle} />
        <StatCard label="در انتظار تأیید نهایی" value={faNum(stats?.awaiting_signature ?? 0)} icon={FileSignature} />
        <StatCard label="تکمیل‌شده" value={faNum(stats?.completed ?? 0)} icon={CheckCircle2} />
        <StatCard label="رویدادهای اخیر" value={faNum(logs.length)} icon={Activity} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-ink">صف بررسی احراز هویت</h2>
            <Link to="/admin/verifications" className="text-2xs text-accent-soft hover:text-accent">
              همه ←
            </Link>
          </div>
          {queue.length === 0 ? (
            <EmptyState icon={ShieldCheck} title="صف خالی است" description="درخواست جدیدی در انتظار بررسی نیست." compact />
          ) : (
            <div className="space-y-2">
              {queue.slice(0, 5).map((r) => (
                <Link
                  key={r.id}
                  to="/admin/verifications"
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5 transition hover:border-white/15"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-ink">
                      {[r.profiles?.first_name, r.profiles?.last_name].filter(Boolean).join(' ') || r.profiles?.email || 'کاربر'}
                    </p>
                    <p className="text-[10px] text-ink-muted num" dir="ltr">{r.reference_code}</p>
                  </div>
                  <VerificationStatusBadge status={r.status as never} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-bold text-ink">قراردادهای در جریان</h2>
            <Link to="/admin/contracts" className="text-2xs text-accent-soft hover:text-accent">
              همه ←
            </Link>
          </div>
          {contracts.length === 0 ? (
            <EmptyState icon={FileText} title="قرارداد فعالی نیست" compact />
          ) : (
            <div className="space-y-2">
              {contracts.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[12px] text-ink">{c.title}</p>
                    <p className="text-[10px] text-ink-muted">{faDate(c.updated_at)}</p>
                  </div>
                  <Badge tone={CONTRACT_STATUS[c.status].tone}>{CONTRACT_STATUS[c.status].label}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="mb-3 font-display text-[15px] font-bold text-ink">آخرین رویدادهای حسابرسی</h2>
        {logs.length === 0 ? (
          <p className="text-2xs text-ink-muted">رویدادی ثبت نشده است.</p>
        ) : (
          <ul className="space-y-2">
            {logs.slice(0, 8).map((log) => (
              <li key={log.id} className="flex items-center justify-between gap-2 border-b border-white/[0.04] pb-2 text-[11px] last:border-0">
                <span className="text-ink-secondary">{log.action}</span>
                <span className="text-[10px] text-ink-muted">
                  {log.entity_type} · {relativeTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
