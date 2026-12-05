import { Database, FileClock, Lock, ShieldCheck, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Callout } from '@/components/ui/feedback';
import { PageHeader, Tabs } from '@/components/ui/display';
import { Badge, Card, Spinner } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { adminAuditLogs } from '@/lib/api';
import { ADMIN_ROLE_LABELS } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { faDateTime, faNum } from '@/lib/utils';

export default function AdminSettings() {
  const { adminRole } = useAuth();
  const [tab, setTab] = useState<'security' | 'audit' | 'retention'>('security');
  const [logs, setLogs] = useState<{ id: string; action: string; entity_type: string; entity_id: string | null; created_at: string; metadata: Record<string, unknown> | null }[]>([]);
  const [settings, setSettings] = useState<{ key: string; value: unknown }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [l, s] = await Promise.all([
          adminAuditLogs(),
          supabase.from('app_settings').select('key, value'),
        ]);
        setLogs(l as never);
        setSettings((s.data as never) ?? []);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const retention = settings.find((s) => s.key === 'identity_retention_days')?.value;

  return (
    <div>
      <PageHeader
        title="تنظیمات و گزارش‌ها"
        description="سیاست‌های امنیتی، سوابق حسابرسی و نگهداری داده‌ها."
        actions={<Badge tone="accent">{adminRole ? ADMIN_ROLE_LABELS[adminRole] : 'مدیر'}</Badge>}
      />

      <Tabs
        tabs={[
          { key: 'security', label: 'امنیت و دسترسی' },
          { key: 'audit', label: 'سوابق حسابرسی' },
          { key: 'retention', label: 'نگهداری داده' },
        ]}
        value={tab}
        onChange={(k) => setTab(k as typeof tab)}
        className="mb-4"
        size="sm"
      />

      {tab === 'security' && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <ShieldCheck className="size-4 text-accent-soft" /> نقش‌ها و مجوزها
            </h2>
            <ul className="space-y-2 text-[11px] leading-6 text-ink-secondary">
              <li><span className="text-ink">مدیر ارشد</span> — دسترسی کامل، تعیین نقش مدیران، مدیریت قالب‌ها و تنظیمات.</li>
              <li><span className="text-ink">کارشناس احراز هویت</span> — بررسی درخواست‌ها، مشاهده مدارک و ثبت تصمیم.</li>
              <li><span className="text-ink">پشتیبانی</span> — مشاهده قراردادها و کاربران بدون دسترسی به مدارک هویتی.</li>
            </ul>
            <Callout tone="neutral" className="mt-3">
              همه مجوزها با Row Level Security و توابع SECURITY DEFINER در پایگاه‌داده اعمال می‌شوند؛ هیچ کاربری
              نمی‌تواند نقش خود را ارتقا دهد.
            </Callout>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <Lock className="size-4 text-accent-soft" /> کنترل دسترسی فایل‌ها
            </h2>
            <ul className="space-y-2 text-[11px] leading-6 text-ink-secondary">
              <li>سطل‌های <span className="text-ink">identity-documents</span>، <span className="text-ink">verification-videos</span> و <span className="text-ink">finalized-contracts</span> خصوصی هستند.</li>
              <li>لینک‌های دسترسی کوتاه‌مدت (۹۰ تا ۳۰۰ ثانیه) و تنها پس از احراز مجوز ساخته می‌شوند.</li>
              <li>هر بار دسترسی مدیر به مدارک در سوابق حسابرسی ثبت می‌شود.</li>
              <li>طرفین قرارداد هیچ‌گاه به مدارک یکدیگر دسترسی ندارند.</li>
            </ul>
          </Card>

          <Card className="p-5 md:col-span-2">
            <h2 className="mb-3 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <Database className="size-4 text-accent-soft" /> معماری پشتیبان
            </h2>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['Authentication', 'Supabase Auth + PKCE'],
                ['Row Level Security', 'فعال روی همه جداول'],
                ['Realtime', 'اعلان‌های درون‌برنامه‌ای'],
                ['Edge Functions', 'لینک امن مدارک و پاک‌سازی دوره‌ای'],
                ['Storage', 'سه سطل خصوصی'],
                ['Audit', 'ثبت تغییر وضعیت و دسترسی'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                  <p className="text-[9px] text-ink-muted">{k}</p>
                  <p className="text-[11px] text-ink">{v}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'audit' && (
        <Card className="overflow-hidden">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Spinner />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-right">
                <thead>
                  <tr className="border-b border-white/[0.07] text-[10px] text-ink-muted">
                    <th className="px-4 py-2.5 font-medium">اقدام</th>
                    <th className="px-4 py-2.5 font-medium">موجودیت</th>
                    <th className="px-4 py-2.5 font-medium">زمان</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-2xs text-ink-muted">سابقه‌ای ثبت نشده است.</td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="border-b border-white/[0.04] last:border-0">
                        <td className="px-4 py-2.5 text-[11px] text-ink">{log.action}</td>
                        <td className="px-4 py-2.5 text-[10px] text-ink-muted">{log.entity_type}</td>
                        <td className="px-4 py-2.5 text-[10px] text-ink-muted">{faDateTime(log.created_at)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {tab === 'retention' && (
        <div className="space-y-3">
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <Timer className="size-4 text-accent-soft" /> سیاست نگهداری داده
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <p className="text-[9px] text-ink-muted">مدت نگهداری مدارک هویتی</p>
                <p className="text-[12px] text-ink num">{faNum(String(retention ?? 180))} روز</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <p className="text-[9px] text-ink-muted">مهلت دعوت‌نامه</p>
                <p className="text-[12px] text-ink num">{faNum(72)} ساعت</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <p className="text-[9px] text-ink-muted">اعتبار لینک امضاشده مدارک</p>
                <p className="text-[12px] text-ink num">{faNum(300)} ثانیه</p>
              </div>
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <p className="text-[9px] text-ink-muted">نگهداری سوابق حسابرسی</p>
                <p className="text-[12px] text-ink">نامحدود (بدون داده حساس)</p>
              </div>
            </div>
            <Callout tone="warning" className="mt-3" title="Legal Hold">
              در صورت وجود الزام قانونی یا اختلاف حقوقی، حذف داده‌های مرتبط متوقف می‌شود. پاک‌سازی توسط Edge
              Function «retention-cleanup» و تنها با تأیید مدیر انجام می‌شود.
            </Callout>
          </Card>

          <Card className="p-5">
            <h2 className="mb-2 flex items-center gap-2 font-display text-[14px] font-bold text-ink">
              <FileClock className="size-4 text-accent-soft" /> درخواست‌های حذف کاربران
            </h2>
            <p className="text-[11px] leading-6 text-ink-secondary">
              درخواست‌های حذف داده در جدول audit_logs با نوع data_deletion_requested ثبت می‌شوند و در این بخش
              قابل پیگیری هستند. حذف واقعی فایل‌ها فقط با اجرای Edge Function پاک‌سازی و پس از بررسی انجام می‌شود.
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
