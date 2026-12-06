import { NumberTicker, Reveal, SparkBars, StatRing } from '@/components/motion';
import { motion } from 'framer-motion';
import { ArrowLeft, FilePlus2, FileText, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AdminLink } from '@/components/layout/AppShell';
import { Callout } from '@/components/ui/feedback';
import { ContractStatusBadge, EmptyState, PageHeader, PixelAvatar, VerificationStatusBadge } from '@/components/ui/display';
import { Badge, Button, Card, Separator } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { listContracts } from '@/lib/api';
import { CONTRACT_STATUS, VERIFICATION_STATUS } from '@/lib/constants';
import type { Contract, ContractStatus } from '@/lib/types';
import { faDate, faNum, relativeTime } from '@/lib/utils';

export default function Dashboard() {
  const { profile, user, identity, verification, displayName, isAdmin } = useAuth();
  const { items: notifications } = useNotifications();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listContracts()
      .then(setContracts)
      .catch(() => setContracts([]))
      .finally(() => setLoading(false));
  }, []);

  const status = verification?.status ?? profile?.identity_status ?? 'not_started';
  const statusConf = VERIFICATION_STATUS[status];
  const identityName = identity ? `${identity.legal_first_name} ${identity.legal_last_name}`.trim() : displayName;

  const active = useMemo(() => contracts.filter((c) => c.status !== 'completed' && c.status !== 'cancelled'), [contracts]);
  const completed = useMemo(() => contracts.filter((c) => c.status === 'completed'), [contracts]);

  const pendingActions = useMemo(() => {
    const actions: { title: string; description: string; to: string; label: string; tone: 'accent' | 'warning' | 'info' }[] = [];
    if (!profile?.onboarding_completed) {
      actions.push({
        title: 'پروفایل خود را کامل کنید',
        description: 'برای ساخت قرارداد، ابتدا اطلاعات پایه را تکمیل کنید.',
        to: '/profile',
        label: 'تکمیل پروفایل',
        tone: 'accent',
      });
    }
    if (status !== 'approved') {
      actions.push({
        title: status === 'not_started' ? 'احراز هویت را شروع کنید' : 'احراز هویت در جریان است',
        description: statusConf.hint,
        to: '/verification',
        label: status === 'not_started' ? 'شروع احراز هویت' : 'مشاهده وضعیت',
        tone: status === 'rejected' || status === 'resubmission_required' ? 'warning' : 'info',
      });
    }
    const awaitingSignature = contracts.filter((c) => c.status === 'awaiting_signature');
    if (awaitingSignature.length) {
      actions.push({
        title: `${faNum(awaitingSignature.length)} قرارداد آماده تأیید نهایی است`,
        description: 'نسخه نهایی را بررسی و تأیید الکترونیکی کنید.',
        to: `/contracts/${awaitingSignature[0].id}`,
        label: 'بررسی قرارداد',
        tone: 'accent',
      });
    }
    const drafts = contracts.filter((c) => c.status === 'draft');
    if (drafts.length) {
      actions.push({
        title: `${faNum(drafts.length)} پیش‌نویس ناتمام دارید`,
        description: 'می‌توانید از همان‌جا که رها کردید ادامه دهید.',
        to: '/contracts?filter=draft',
        label: 'ادامه پیش‌نویس',
        tone: 'info',
      });
    }
    return actions;
  }, [profile, status, statusConf.hint, contracts]);

  const greeting = timeGreeting();

  const verificationPercent =
    status === 'approved'
      ? 100
      : status === 'under_review' || status === 'submitted'
        ? 62
        : status === 'resubmission_required' || status === 'rejected'
          ? 40
          : 14;

  const weekActivity = (() => {
    const labels = ['ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'];
    const today = new Date();
    return Array.from({ length: 7 }, (_, index) => {
      const day = new Date(today);
      day.setDate(today.getDate() - (6 - index));
      const key = day.toDateString();
      const value = notifications.filter((n) => new Date(n.created_at).toDateString() === key).length;
      return { label: labels[day.getDay()], value };
    });
  })();

  return (
    <div className="space-y-5">
      {/* Hero greeting */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-[26px] border border-white/[0.07] bg-card/80 p-5 md:p-6"
      >
        <div className="hero-glow pointer-events-none absolute inset-0 opacity-70" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <PixelAvatar seed={profile?.avatar_seed ?? user?.id ?? 'peymano'} config={profile?.avatar_config} size={56} ring />
            <div>
              <p className="text-2xs text-ink-muted">{greeting} 👋</p>
              <h1 className="font-display text-xl font-bold leading-tight text-ink">{identityName}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <VerificationStatusBadge status={status} />
                {completed.length > 0 && <Badge tone="success">{faNum(completed.length)} قرارداد تکمیل‌شده</Badge>}
                {isAdmin && <AdminLink />}
              </div>
            </div>
          </div>
          <Link to="/contracts/new" className="shrink-0">
            <Button size="lg" leftIcon={<FilePlus2 className="size-[18px]" />} className="w-full sm:w-auto">
              ساخت قرارداد
            </Button>
          </Link>
        </div>
      </motion.div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="space-y-4">
          {/* Pending actions */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-ink">کارهای در انتظار شما</h2>
              <span className="text-2xs text-ink-muted num">{faNum(pendingActions.length)} مورد</span>
            </div>
            {pendingActions.length === 0 ? (
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-ok/12 text-ok">
                    <Sparkles className="size-4" />
                  </span>
                  <p className="text-[13px] text-ink-secondary">همه‌چیز مرتب است. قرارداد جدیدی بسازید یا قراردادهای فعال را بررسی کنید.</p>
                </div>
              </Card>
            ) : (
              <div className="space-y-2">
                {pendingActions.map((a) => (
                  <Link
                    key={a.title}
                    to={a.to}
                    className="spotlight lift group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-card/70 p-3.5 hover:border-white/[0.14] hover:bg-card"
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${
                        a.tone === 'accent' ? 'bg-accent/12 text-accent-soft' : a.tone === 'warning' ? 'bg-warn/12 text-warn' : 'bg-[#57B8E4]/12 text-[#8FD6F6]'
                      }`}
                    >
                      <ShieldCheck className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-ink">{a.title}</p>
                      <p className="mt-0.5 line-clamp-1 text-2xs text-ink-muted">{a.description}</p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1 text-2xs font-medium text-accent-soft sm:flex">
                      {a.label}
                      <ArrowLeft className="size-3.5 transition group-hover:-translate-x-0.5" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Recent contracts */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="font-display text-[15px] font-bold text-ink">قراردادهای اخیر</h2>
              <Link to="/contracts" className="text-2xs text-accent-soft transition hover:text-accent">
                همه قراردادها ←
              </Link>
            </div>
            {loading ? (
              <div className="space-y-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-[72px] animate-pulse rounded-2xl bg-white/[0.03]" />
                ))}
              </div>
            ) : contracts.length === 0 ? (
              <Card>
                <EmptyState
                  icon={FileText}
                  title="هنوز قراردادی نساخته‌اید"
                  description="با انتخاب یک قالب آماده، در شش گام ساده اولین قرارداد خود را بسازید."
                  compact
                  action={
                    <Link to="/contracts/new">
                      <Button size="sm" leftIcon={<FilePlus2 className="size-4" />}>ساخت اولین قرارداد</Button>
                    </Link>
                  }
                />
              </Card>
            ) : (
              <div className="space-y-2">
                {contracts.slice(0, 4).map((c) => (
                  <Link
                    key={c.id}
                    to={`/contracts/${c.id}`}
                    className="spotlight lift group flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-card/70 p-3.5 hover:border-white/[0.14] hover:bg-card"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.04] text-ink-secondary">
                      <FileText className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-ink">{c.title}</p>
                      <p className="mt-0.5 text-[10px] text-ink-muted">
                        {c.contract_templates?.title ?? 'قرارداد'} · نسخه {faNum(c.current_version)} · {faDate(c.updated_at)}
                      </p>
                    </div>
                    <ContractStatusBadge status={c.status as ContractStatus} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Side column */}
        <div className="space-y-4">
          <Reveal delay={0.05}>
          <Card className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-[14px] font-bold text-ink">وضعیت احراز هویت</h2>
                  <VerificationStatusBadge status={status} />
                </div>
                <p className="mt-2 text-[12px] leading-6 text-ink-secondary">{statusConf.hint}</p>
              </div>
              <StatRing value={verificationPercent} size={86} thickness={7}>
                <NumberTicker value={verificationPercent} className="font-display text-[15px] font-bold text-ink" suffix="٪" />
                <span className="mt-0.5 text-[9px] text-ink-muted">تکمیل</span>
              </StatRing>
            </div>
            <Separator className="my-3" />
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: 'فعال', value: active.length },
                { label: 'تکمیل‌شده', value: completed.length },
                { label: 'خوانده‌نشده', value: notifications.filter((n) => !n.read_at).length },
              ].map((item) => (
                <div key={item.label} className="rounded-xl border border-white/[0.06] bg-white/[0.02] px-2 py-2">
                  <NumberTicker value={item.value} className="block font-display text-[16px] font-bold text-ink" />
                  <span className="mt-0.5 block text-[9px] text-ink-muted">{item.label}</span>
                </div>
              ))}
            </div>
            {status !== 'approved' && (
              <Link to="/verification" className="mt-3 block">
                <Button variant="secondary" size="sm" fullWidth>
                  {status === 'not_started' ? 'شروع احراز هویت' : 'مشاهده جزئیات'}
                </Button>
              </Link>
            )}
          </Card>
          </Reveal>

          <Reveal delay={0.12}>
          <Card className="p-4">
            <h2 className="mb-3 font-display text-[14px] font-bold text-ink">آخرین رویدادها</h2>
            {notifications.length === 0 ? (
              <p className="text-2xs leading-6 text-ink-muted">هنوز رویدادی ثبت نشده است.</p>
            ) : (
              <ul className="space-y-3">
                {notifications.slice(0, 5).map((n) => (
                  <li key={n.id} className="flex items-start gap-2.5">
                    <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${n.read_at ? 'bg-white/20' : 'bg-accent'}`} />
                    <div className="min-w-0">
                      <p className="text-[12px] leading-5 text-ink-secondary">{n.title}</p>
                      <p className="text-[10px] text-ink-muted">{relativeTime(n.created_at)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          </Reveal>

          <Reveal delay={0.16}>
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-[14px] font-bold text-ink">فعالیت هفت روز گذشته</h2>
              <span className="text-[10px] text-ink-muted">رویدادها</span>
            </div>
            <SparkBars data={weekActivity} className="h-24" />
          </Card>
          </Reveal>

          <Reveal delay={0.22}>
          <Card className="overflow-hidden">
            <div className="relative p-4">
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-l from-accent/10 to-transparent" />
              <div className="relative">
                <div className="mb-2 flex items-center gap-2">
                  <Users className="size-4 text-accent-soft" />
                  <p className="font-display text-[13px] font-bold text-ink">دعوت طرف دوم</p>
                </div>
                <p className="text-2xs leading-6 text-ink-muted">
                  پس از تأیید هویت شما، لینک اختصاصی دعوت طرف دوم در صفحه قرارداد فعال می‌شود.
                </p>
              </div>
            </div>
          </Card>
          </Reveal>
        </div>
      </div>

      {!profile?.onboarding_completed && (
        <Callout tone="accent" title="پروفایل شما تکمیل نشده است">
          برای استفاده کامل از پیمانو، اطلاعات پایه و هویتی خود را تکمیل کنید.
          <div className="mt-2">
            <Link to="/profile" className="text-accent-soft underline-offset-4 hover:underline">
              تکمیل پروفایل
            </Link>
          </div>
        </Callout>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-ink-muted">{label}</span>
      <span className="font-medium text-ink num">{value}</span>
    </div>
  );
}

function timeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'صبح بخیر';
  if (hour < 17) return 'ظهر بخیر';
  return 'شب بخیر';
}

export { CONTRACT_STATUS };
