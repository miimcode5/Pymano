import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Book,
  Brush,
  Check,
  CloudOff,
  FileText,
  Film,
  Image as ImageIcon,
  Instagram,
  Loader2,
  Monitor,
  Package,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Type,
  UploadCloud,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ContractDocument } from '@/components/contract/ContractDocument';
import { Callout, useToast } from '@/components/ui/feedback';
import { Stepper } from '@/components/ui/display';
import { Badge, Button, Card, Field, Input, Select, Textarea } from '@/components/ui/primitives';
import { useAuth } from '@/context/AuthContext';
import { createContract, listTemplateClauses, listTemplates, saveDraft, submitContract } from '@/lib/api';
import { CURRENCIES, TEMPLATE_SEEDS } from '@/lib/constants';
import type { ContractPayload, ContractTemplate } from '@/lib/types';
import { faNum, formatMoney, parseAmount, toLatinDigits } from '@/lib/utils';

const ICONS: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  palette: Palette,
  type: Type,
  package: Package,
  image: ImageIcon,
  book: Book,
  instagram: Instagram,
  brush: Brush,
  film: Film,
  monitor: Monitor,
  'file-text': FileText,
};

const STEPS = [
  { key: 'template', label: 'نوع قرارداد' },
  { key: 'parties', label: 'طرفین' },
  { key: 'project', label: 'اطلاعات پروژه' },
  { key: 'financial', label: 'شرایط مالی' },
  { key: 'conditions', label: 'شروط قرارداد' },
  { key: 'preview', label: 'پیش‌نمایش' },
];

export default function ContractNew() {
  const [params] = useSearchParams();
  const draftId = params.get('draft');
  const templateSlug = params.get('template');
  const navigate = useNavigate();
  const { user, identity, profile, displayName, verification } = useAuth();
  const { push } = useToast();

  const [templates, setTemplates] = useState<ContractTemplate[]>([]);
  const [step, setStep] = useState(0);
  const [contractId, setContractId] = useState<string | null>(draftId);
  const [reference, setReference] = useState<string>('');
  const [version, setVersion] = useState(1);
  const [payload, setPayload] = useState<ContractPayload>({ clauses: [], deliverables: [], financial: { currency: 'IRT', installments: [] } });
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [maxStep, setMaxStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const firstRender = useRef(true);

  const legalName = identity ? `${identity.legal_first_name} ${identity.legal_last_name}`.trim() : displayName;

  /* ------------------------------- bootstrap ------------------------------ */
  useEffect(() => {
    (async () => {
      try {
        const tpl = await listTemplates();
        setTemplates(tpl);
        if (draftId) {
          const { getContract, getContractVersions } = await import('@/lib/api');
          const [contract, versions] = await Promise.all([getContract(draftId), getContractVersions(draftId)]);
          if (contract) {
            setContractId(contract.id);
            setReference(contract.reference_code);
            setVersion(contract.current_version);
            const current = versions.find((v) => v.version === contract.current_version);
            if (current?.payload) setPayload(normalizePayload(current.payload));
            setStep(2);
            setMaxStep(5);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'بارگذاری اطلاعات ناموفق بود.');
      } finally {
        setLoading(false);
      }
    })();
  }, [draftId]);

  /* ------------------------------- autosave ------------------------------- */
  const persist = useCallback(
    async (nextPayload: ContractPayload) => {
      if (!contractId) return;
      setSaveState('saving');
      try {
        const res = await saveDraft(contractId, nextPayload, nextPayload.title?.trim() || 'قرارداد بدون عنوان', parseAmount(nextPayload.financial?.amount ?? null));
        setVersion(res.version);
        setSavedAt(res.saved_at);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [contractId],
  );

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (!contractId) return;
    const timer = setTimeout(() => persist(payload), 1100);
    return () => clearTimeout(timer);
  }, [payload, contractId, persist]);

  /* ------------------------------- template ------------------------------- */
  const chooseTemplate = async (template: ContractTemplate | null) => {
    setError(null);
    setCreating(true);
    try {
      const seed = TEMPLATE_SEEDS.find((t) => t.slug === (template?.slug ?? 'custom'));
      let clauses = seed?.clauses ?? [];
      if (template) {
        const versionRow = await listTemplateClauses(template.id);
        const dbClauses = (versionRow?.payload as { clauses?: { key: string; title: string; body: string }[] } | undefined)?.clauses;
        if (dbClauses?.length) clauses = dbClauses;
      }

      const created = await createContract(template?.id ?? null);
      setContractId(created.contract_id);
      setVersion(created.version);
      const initial: ContractPayload = {
        template_slug: template?.slug ?? 'custom',
        title: template ? template.title.replace('قرارداد ', '') : '',
        description: '',
        scope: '',
        deliverables: [''],
        revisions: '3',
        start_date: '',
        deadline: '',
        extra_requirements: '',
        financial: { amount: '', currency: 'IRT', deposit: '', installments: [], payment_deadline: '', payment_terms: '۵۰٪ پیش‌پرداخت و ۵۰٪ پس از تحویل نهایی', extra_costs: '' },
        clauses,
        parties: {
          first: {
            full_name: legalName,
            role_title: 'کارفرما',
            email: profile?.email ?? user?.email ?? '',
            phone: profile?.phone ?? '',
          },
          second: { full_name: '', role_title: 'پیمانکار', email: '', phone: '' },
        },
      };
      setPayload(initial);
      setStep(1);
      setMaxStep(5);
      await persist(initial);
      // Fetch the human readable reference code
      const { getContract } = await import('@/lib/api');
      const contract = await getContract(created.contract_id);
      if (contract) setReference(contract.reference_code);
      push({ kind: 'success', title: 'پیش‌نویس قرارداد ساخته شد', description: 'اطلاعات به‌صورت خودکار ذخیره می‌شود.' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ایجاد قرارداد ناموفق بود.');
    } finally {
      setCreating(false);
    }
  };

  /* -------------------------------- steps -------------------------------- */
  const validateStep = (target: number): string | null => {
    if (target <= 1) {
      if (!contractId) return 'ابتدا یک قالب انتخاب کنید.';
    }
    if (target >= 2) {
      if (!payload.parties?.second?.full_name?.trim()) return 'نام طرف دوم قرارداد را وارد کنید.';
      if (!payload.parties?.second?.email?.trim()) return 'ایمیل طرف دوم برای ارسال دعوت‌نامه لازم است.';
    }
    if (target >= 3) {
      if (!payload.title?.trim()) return 'عنوان پروژه را وارد کنید.';
      if (!payload.description?.trim()) return 'شرح پروژه را وارد کنید.';
      if (!payload.deadline) return 'مهلت تحویل را مشخص کنید.';
    }
    if (target >= 4) {
      if (!parseAmount(payload.financial?.amount ?? null)) return 'مبلغ قرارداد را وارد کنید.';
    }
    return null;
  };

  const go = (target: number) => {
    const message = validateStep(target);
    if (message) {
      setError(message);
      return;
    }
    setError(null);
    setDirection(target >= step ? 1 : -1);
    setStep(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const submit = async () => {
    if (!contractId) return;
    setSubmitting(true);
    setError(null);
    try {
      await persist(payload);
      await submitContract(contractId);
      push({ kind: 'success', title: 'قرارداد ثبت شد', description: 'مرحله بعد: احراز هویت طرف اول.' });
      navigate(`/contracts/${contractId}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت قرارداد ناموفق بود.');
    } finally {
      setSubmitting(false);
    }
  };

  const update = (patch: Partial<ContractPayload>) => setPayload((prev) => ({ ...prev, ...patch }));
  const updateFinancial = (patch: Partial<NonNullable<ContractPayload['financial']>>) =>
    setPayload((prev) => ({ ...prev, financial: { ...prev.financial, ...patch } }));
  const updateParty = (role: 'first' | 'second', patch: Partial<NonNullable<ContractPayload['parties']>['first']>) =>
    setPayload((prev) => ({
      ...prev,
      parties: { ...prev.parties, [role]: { ...(prev.parties?.[role] ?? {}), ...patch } },
    }));

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.slug === payload.template_slug) ?? TEMPLATE_SEEDS.find((t) => t.slug === payload.template_slug),
    [templates, payload.template_slug],
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-accent" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Link to="/contracts" className="text-2xs text-ink-muted transition hover:text-ink">
              قراردادهای من
            </Link>
            <span className="text-2xs text-ink-muted">/</span>
            <span className="text-2xs text-accent-soft">قرارداد جدید</span>
          </div>
          <h1 className="font-display text-xl font-bold text-ink">
            {contractId ? payload.title || selectedTemplate?.title || 'قرارداد جدید' : 'ساخت قرارداد جدید'}
          </h1>
          {reference && <p className="mt-1 text-[10px] text-ink-muted num" dir="ltr">{reference}</p>}
        </div>
        <div className="flex items-center gap-2">
          <SaveIndicator state={saveState} savedAt={savedAt} onRetry={() => persist(payload)} />
          {contractId && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                persist(payload);
                navigate(`/contracts/${contractId}`);
              }}
            >
              ذخیره و خروج
            </Button>
          )}
        </div>
      </div>

      {contractId && (
        <div className="mb-5 rounded-2xl border border-white/[0.07] bg-surface/60 p-2">
          <Stepper steps={STEPS} current={step} maxReached={maxStep} onSelect={(i) => i < step && go(i)} />
          <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-l from-accent to-accent-soft"
              initial={false}
              animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </div>
      )}

      {error && (
        <Callout tone="danger" className="mb-4" icon={<AlertCircle className="size-4" />}>
          {error}
        </Callout>
      )}

      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          initial={{ opacity: 0, x: direction > 0 ? -34 : 34, filter: 'blur(6px)' }}
          animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
          exit={{ opacity: 0, x: direction > 0 ? 26 : -26, filter: 'blur(4px)' }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* STEP 0 — template */}
          {step === 0 && (
            <Card className="p-5 md:p-6">
              <h2 className="font-display text-base font-bold text-ink">چه نوع قراردادی می‌سازید؟</h2>
              <p className="mt-1 text-[12px] text-ink-muted">قالب مناسب را انتخاب کنید؛ بندهای قرارداد قابل ویرایش هستند.</p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {templates.length === 0 &&
                  TEMPLATE_SEEDS.map((t) => {
                    const Icon = ICONS[t.icon] ?? FileText;
                    const disabled = templateSlug ? templateSlug !== t.slug : false;
                    return (
                      <button
                        key={t.slug}
                        disabled={creating || disabled}
                        onClick={() => chooseTemplate(null)}
                        className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-right transition hover:border-accent/30 hover:bg-accent/[0.05] disabled:opacity-40"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-ink-secondary">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-medium text-ink">{t.title}</span>
                          <span className="mt-0.5 block text-[10px] leading-5 text-ink-muted">{t.description}</span>
                        </span>
                      </button>
                    );
                  })}
                {templates.map((t) => {
                  const Icon = ICONS[t.icon] ?? FileText;
                  return (
                    <button
                      key={t.id}
                      disabled={creating}
                      onClick={() => chooseTemplate(t)}
                      className="flex items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-3.5 text-right transition hover:border-accent/30 hover:bg-accent/[0.05] disabled:opacity-50"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.05] text-ink-secondary">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-medium text-ink">{t.title}</span>
                        <span className="mt-0.5 block text-[10px] leading-5 text-ink-muted">{t.description}</span>
                      </span>
                      <Badge tone="neutral" className="mr-auto shrink-0">{t.category}</Badge>
                    </button>
                  );
                })}
              </div>
              {creating && (
                <div className="mt-4 flex items-center gap-2 text-2xs text-ink-muted">
                  <Loader2 className="size-3.5 animate-spin" /> در حال ساخت پیش‌نویس…
                </div>
              )}
              <Callout tone="info" className="mt-5">
                قالب‌ها توسط مدیران پیمانو نگهداری می‌شوند. بندهای حقوقی قابل ویرایش‌اند و پیمانو جایگزین مشاوره
                حقوقی تخصصی نیست.
              </Callout>
            </Card>
          )}

          {/* STEP 1 — parties */}
          {step === 1 && (
            <div className="space-y-4">
              <Card className="p-5 md:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-ink">طرفین قرارداد</h2>
                  <Badge tone="accent">شما طرف اول هستید</Badge>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <p className="mb-3 text-2xs font-medium text-accent-soft">طرف اول (شما)</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="نام و نام خانوادگی">
                      <Input value={payload.parties?.first?.full_name ?? ''} onChange={(e) => updateParty('first', { full_name: e.target.value })} />
                    </Field>
                    <Field label="نقش در قرارداد">
                      <Input value={payload.parties?.first?.role_title ?? ''} onChange={(e) => updateParty('first', { role_title: e.target.value })} placeholder="کارفرما" />
                    </Field>
                    <Field label="ایمیل">
                      <Input value={payload.parties?.first?.email ?? ''} onChange={(e) => updateParty('first', { email: e.target.value })} dir="ltr" className="text-left" />
                    </Field>
                    <Field label="شماره تماس">
                      <Input value={payload.parties?.first?.phone ?? ''} onChange={(e) => updateParty('first', { phone: e.target.value })} dir="ltr" className="text-left" />
                    </Field>
                  </div>
                  <p className="mt-3 text-[10px] leading-5 text-ink-muted">
                    اطلاعات هویتی شما برای طرف دوم نمایش داده نمی‌شود؛ فقط نام و نقش شما در سند قرارداد می‌آید.
                  </p>
                </div>

                <div className="mt-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                  <p className="mb-3 text-2xs font-medium text-accent-soft">طرف دوم</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="نام و نام خانوادگی" required>
                      <Input value={payload.parties?.second?.full_name ?? ''} onChange={(e) => updateParty('second', { full_name: e.target.value })} placeholder="نام طرف دوم" />
                    </Field>
                    <Field label="نقش در قرارداد">
                      <Input value={payload.parties?.second?.role_title ?? ''} onChange={(e) => updateParty('second', { role_title: e.target.value })} placeholder="پیمانکار" />
                    </Field>
                    <Field label="ایمیل" required hint="لینک دعوت به این ایمیل ارسال/نمایش داده می‌شود">
                      <Input value={payload.parties?.second?.email ?? ''} onChange={(e) => updateParty('second', { email: e.target.value })} dir="ltr" className="text-left" placeholder="contractor@example.com" />
                    </Field>
                    <Field label="شماره تماس">
                      <Input value={payload.parties?.second?.phone ?? ''} onChange={(e) => updateParty('second', { phone: e.target.value })} dir="ltr" className="text-left" />
                    </Field>
                  </div>
                </div>
              </Card>
              <StepNav onBack={() => go(0)} onNext={() => go(2)} />
            </div>
          )}

          {/* STEP 2 — project */}
          {step === 2 && (
            <div className="space-y-4">
              <Card className="p-5 md:p-6">
                <h2 className="mb-4 font-display text-base font-bold text-ink">اطلاعات پروژه</h2>
                <div className="space-y-4">
                  <Field label="عنوان پروژه" required counter={`${faNum((payload.title ?? '').length)}/۸۰`}>
                    <Input value={payload.title ?? ''} onChange={(e) => update({ title: e.target.value.slice(0, 80) })} placeholder="مثلاً طراحی لوگوی برند آرمان" />
                  </Field>
                  <Field label="شرح پروژه" required>
                    <Textarea value={payload.description ?? ''} onChange={(e) => update({ description: e.target.value })} placeholder="توضیح مختصر از هدف و انتظارات پروژه" />
                  </Field>
                  <Field label="دامنه خدمات">
                    <Textarea value={payload.scope ?? ''} onChange={(e) => update({ scope: e.target.value })} placeholder="خروجی‌ها، محدوده کار و موارد خارج از محدوده" />
                  </Field>

                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-[13px] font-medium text-ink-secondary">تحویل‌شدنی‌ها</p>
                      <Button size="sm" variant="ghost" leftIcon={<Plus className="size-3.5" />} onClick={() => update({ deliverables: [...(payload.deliverables ?? []), ''] })}>
                        افزودن
                      </Button>
                    </div>
                    <div className="space-y-2">
                      {(payload.deliverables ?? ['']).map((d, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className="w-5 text-center text-2xs text-ink-muted num">{faNum(i + 1)}</span>
                          <Input
                            value={d}
                            onChange={(e) => {
                              const next = [...(payload.deliverables ?? [])];
                              next[i] = e.target.value;
                              update({ deliverables: next });
                            }}
                            placeholder="مثلاً فایل AI و PNG لوگو"
                          />
                          <button
                            onClick={() => update({ deliverables: (payload.deliverables ?? []).filter((_, idx) => idx !== i) })}
                            className="rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-danger"
                            aria-label="حذف"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <Field label="تعداد بازبینی">
                      <Input value={payload.revisions ?? ''} onChange={(e) => update({ revisions: toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 2) })} placeholder="3" dir="ltr" className="text-left num" />
                    </Field>
                    <Field label="تاریخ شروع">
                      <Input type="date" value={payload.start_date ?? ''} onChange={(e) => update({ start_date: e.target.value })} dir="ltr" className="text-left" />
                    </Field>
                    <Field label="مهلت تحویل" required>
                      <Input type="date" value={payload.deadline ?? ''} onChange={(e) => update({ deadline: e.target.value })} dir="ltr" className="text-left" />
                    </Field>
                  </div>

                  <Field label="الزامات تکمیلی">
                    <Textarea value={payload.extra_requirements ?? ''} onChange={(e) => update({ extra_requirements: e.target.value })} placeholder="دسترسی‌ها، فایل‌های ورودی یا شرایط ویژه" />
                  </Field>
                </div>
              </Card>
              <StepNav onBack={() => go(1)} onNext={() => go(3)} />
            </div>
          )}

          {/* STEP 3 — financial */}
          {step === 3 && (
            <div className="space-y-4">
              <Card className="p-5 md:p-6">
                <h2 className="mb-4 font-display text-base font-bold text-ink">شرایط مالی</h2>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="مبلغ کل قرارداد" required className="sm:col-span-2">
                    <Input
                      value={payload.financial?.amount ?? ''}
                      onChange={(e) => updateFinancial({ amount: toLatinDigits(e.target.value).replace(/[^\d]/g, '') })}
                      placeholder="45000000"
                      inputMode="numeric"
                      dir="ltr"
                      className="text-left num"
                    />
                    {parseAmount(payload.financial?.amount ?? null) && (
                      <p className="mt-1.5 text-2xs text-ink-muted">{formatMoney(parseAmount(payload.financial?.amount ?? null), payload.financial?.currency)}</p>
                    )}
                  </Field>
                  <Field label="واحد پول">
                    <Select value={payload.financial?.currency ?? 'IRT'} onChange={(e) => updateFinancial({ currency: e.target.value })}>
                      {CURRENCIES.map((c) => (
                        <option key={c.value} value={c.value}>{c.label}</option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="پیش‌پرداخت">
                    <Input value={payload.financial?.deposit ?? ''} onChange={(e) => updateFinancial({ deposit: toLatinDigits(e.target.value).replace(/[^\d]/g, '') })} placeholder="20000000" dir="ltr" className="text-left num" />
                  </Field>
                  <Field label="مهلت پرداخت">
                    <Input type="date" value={payload.financial?.payment_deadline ?? ''} onChange={(e) => updateFinancial({ payment_deadline: e.target.value })} dir="ltr" className="text-left" />
                  </Field>
                </div>

                <div className="mt-4">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[13px] font-medium text-ink-secondary">اقساط</p>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Plus className="size-3.5" />}
                      onClick={() =>
                        updateFinancial({
                          installments: [...(payload.financial?.installments ?? []), { title: '', amount: '', due: '' }],
                        })
                      }
                    >
                      افزودن قسط
                    </Button>
                  </div>
                  {(payload.financial?.installments ?? []).length === 0 ? (
                    <p className="rounded-xl border border-dashed border-white/10 px-3 py-4 text-center text-2xs text-ink-muted">
                      قسطی تعریف نشده است. برای پرداخت مرحله‌ای می‌توانید قسط اضافه کنید.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {(payload.financial?.installments ?? []).map((inst, i) => (
                        <div key={i} className="grid gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 sm:grid-cols-[1fr_1fr_1fr_auto]">
                          <Input
                            value={inst.title}
                            placeholder={`عنوان قسط ${faNum(i + 1)}`}
                            onChange={(e) => {
                              const next = [...(payload.financial?.installments ?? [])];
                              next[i] = { ...inst, title: e.target.value };
                              updateFinancial({ installments: next });
                            }}
                          />
                          <Input
                            value={inst.amount}
                            placeholder="مبلغ"
                            dir="ltr"
                            className="text-left num"
                            onChange={(e) => {
                              const next = [...(payload.financial?.installments ?? [])];
                              next[i] = { ...inst, amount: toLatinDigits(e.target.value).replace(/[^\d]/g, '') };
                              updateFinancial({ installments: next });
                            }}
                          />
                          <Input
                            type="date"
                            value={inst.due}
                            dir="ltr"
                            className="text-left"
                            onChange={(e) => {
                              const next = [...(payload.financial?.installments ?? [])];
                              next[i] = { ...inst, due: e.target.value };
                              updateFinancial({ installments: next });
                            }}
                          />
                          <button
                            onClick={() => updateFinancial({ installments: (payload.financial?.installments ?? []).filter((_, idx) => idx !== i) })}
                            className="rounded-lg p-2 text-ink-muted transition hover:bg-white/5 hover:text-danger"
                            aria-label="حذف قسط"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 grid gap-4">
                  <Field label="شرایط پرداخت">
                    <Input value={payload.financial?.payment_terms ?? ''} onChange={(e) => updateFinancial({ payment_terms: e.target.value })} placeholder="مثلاً ۵۰٪ پیش‌پرداخت، ۵۰٪ پس از تحویل" />
                  </Field>
                  <Field label="هزینه‌های اضافی">
                    <Input value={payload.financial?.extra_costs ?? ''} onChange={(e) => updateFinancial({ extra_costs: e.target.value })} placeholder="مثلاً هزینه چاپ یا خرید فونت" />
                  </Field>
                </div>
              </Card>
              <StepNav onBack={() => go(2)} onNext={() => go(4)} />
            </div>
          )}

          {/* STEP 4 — conditions */}
          {step === 4 && (
            <div className="space-y-4">
              <Card className="p-5 md:p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">شروط و تعهدات</h2>
                    <p className="mt-1 text-[12px] text-ink-muted">بندهای قالب را مطالعه و در صورت نیاز ویرایش کنید.</p>
                  </div>
                  <Badge tone="neutral">{faNum(payload.clauses?.length ?? 0)} بند</Badge>
                </div>
                <div className="space-y-2">
                  {(payload.clauses ?? []).map((clause, i) => (
                    <details key={clause.key} className="group rounded-2xl border border-white/[0.07] bg-white/[0.02]">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3.5">
                        <span className="text-[13px] font-medium text-ink">{clause.title}</span>
                        <span className="text-2xs text-ink-muted group-open:hidden">ویرایش</span>
                        <Check className="hidden size-4 text-ok group-open:block" />
                      </summary>
                      <div className="border-t border-white/[0.06] p-3.5">
                        <Textarea
                          value={clause.body}
                          className="min-h-[96px] text-[12px]"
                          onChange={(e) => {
                            const next = [...(payload.clauses ?? [])];
                            next[i] = { ...clause, body: e.target.value };
                            update({ clauses: next });
                          }}
                        />
                      </div>
                    </details>
                  ))}
                </div>

                <Field label="یادداشت‌های طرفین" className="mt-4">
                  <Textarea value={payload.notes ?? ''} onChange={(e) => update({ notes: e.target.value })} placeholder="نکات توافق‌شده خارج از بندهای استاندارد" />
                </Field>

                <Callout tone="warning" className="mt-4">
                  مسئولیت نهایی متن حقوقی بر عهده طرفین است. پیش از تأیید، متن را با دقت بخوانید.
                </Callout>
              </Card>
              <StepNav onBack={() => go(3)} onNext={() => go(5)} />
            </div>
          )}

          {/* STEP 5 — preview */}
          {step === 5 && (
            <div className="space-y-4">
              <Card className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-ink">پیش‌نمایش نهایی</h2>
                    <p className="mt-1 text-[12px] text-ink-muted">
                      پس از ثبت، مرحله احراز هویت طرف اول آغاز می‌شود. تا قبل از تأیید نهایی، امکان ویرایش دارید.
                    </p>
                  </div>
                  <Badge tone="accent">نسخه {faNum(version)}</Badge>
                </div>
              </Card>

              <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#efe9e3] p-3">
                <ContractDocument
                  payload={payload}
                  meta={{
                    title: payload.title || 'قرارداد بدون عنوان',
                    reference: reference || 'PENDING',
                    version,
                    createdAt: new Date().toISOString(),
                    statusLabel: 'پیش‌نویس',
                  }}
                  compact
                />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="secondary" onClick={() => go(4)} className="sm:w-auto">
                  بازگشت و ویرایش
                </Button>
                <Button fullWidth loading={submitting} onClick={submit} leftIcon={<UploadCloud className="size-4" />}>
                  ثبت قرارداد و شروع احراز هویت
                </Button>
              </div>

              {verification?.status === 'approved' && (
                <Callout tone="success" title="هویت شما قبلاً تأیید شده است">
                  پس از ثبت، می‌توانید بلافاصله طرف دوم را دعوت کنید.
                </Callout>
              )}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function StepNav({ onBack, onNext }: { onBack: () => void; onNext: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" onClick={onBack} leftIcon={<ArrowRight className="size-4" />}>
        مرحله قبل
      </Button>
      <Button onClick={onNext} rightIcon={<ArrowLeft className="size-4" />}>
        مرحله بعد
      </Button>
    </div>
  );
}

function SaveIndicator({ state, savedAt, onRetry }: { state: 'idle' | 'saving' | 'saved' | 'error'; savedAt: string | null; onRetry: () => void }) {
  if (state === 'idle') return null;
  if (state === 'saving')
    return (
      <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-2 py-1 text-[10px] text-ink-muted">
        <Loader2 className="size-3 animate-spin" /> در حال ذخیره
      </span>
    );
  if (state === 'error')
    return (
      <button onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-lg border border-danger/30 bg-danger/10 px-2 py-1 text-[10px] text-danger">
        <CloudOff className="size-3" /> خطای ذخیره — تلاش مجدد
      </button>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-lg border border-ok/25 bg-ok/10 px-2 py-1 text-[10px] text-[#7FE0B4]">
      <Check className="size-3" /> ذخیره شد{savedAt ? ` · ${new Date(savedAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}` : ''}
    </span>
  );
}

function normalizePayload(payload: ContractPayload): ContractPayload {
  return {
    ...payload,
    deliverables: payload.deliverables?.length ? payload.deliverables : [''],
    clauses: payload.clauses ?? [],
    financial: { currency: 'IRT', installments: [], ...(payload.financial ?? {}) },
    parties: payload.parties ?? {},
  };
}
