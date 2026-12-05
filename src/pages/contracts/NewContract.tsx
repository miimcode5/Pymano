import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brush,
  Check,
  CheckCircle2,
  Clapperboard,
  Cloud,
  CloudOff,
  FileText,
  Image as ImageIcon,
  Instagram,
  Loader2,
  Monitor,
  Package,
  Palette,
  PenTool,
  Plus,
  Save,
  Send,
  Trash2,
  Type,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ContractDocument } from '../../components/ContractDocument'
import {
  Badge,
  Button,
  Card,
  ErrorNote,
  Field,
  InfoNote,
  Input,
  Select,
  Stepper,
  Textarea,
  cn,
} from '../../components/ui'
import { useApp } from '../../lib/app'
import { emptyContractData, remainingAmount, templateBySlug, validateContract } from '../../lib/contracts'
import { faNum, money, toLatinDigits } from '../../lib/format'
import { CONTRACT_TEMPLATES } from '../../lib/templates'
import type { Contract, ContractData } from '../../lib/types'

const ICONS: Record<string, typeof FileText> = {
  PenTool,
  Palette,
  Type,
  Package,
  Image: ImageIcon,
  BookOpen,
  Instagram,
  Brush,
  Clapperboard,
  Monitor,
  FileText,
}

const STEPS = ['نوع قرارداد', 'طرفین', 'اطلاعات پروژه', 'شرایط مالی', 'بندها', 'پیش‌نمایش']

type SaveState = 'idle' | 'dirty' | 'saving' | 'saved' | 'error'

export default function NewContract() {
  const { user, backend, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const draftId = params.get('draft')
  const typeParam = params.get('type')

  const [step, setStep] = useState(typeParam ? 1 : 0)
  const [contract, setContract] = useState<Contract | null>(null)
  const [data, setData] = useState<ContractData>(() => emptyContractData(typeParam ?? CONTRACT_TEMPLATES[0].slug, user?.profile ?? null))
  const [title, setTitle] = useState('')
  const [saveState, setSaveState] = useState<SaveState>('idle')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(Boolean(draftId))
  const dirtyRef = useRef(false)
  const firstRender = useRef(true)

  // Load an existing draft
  useEffect(() => {
    if (!draftId) return
    let alive = true
    backend
      .contract(draftId)
      .then((c) => {
        if (!alive || !c) return
        setContract(c)
        setData(c.data)
        setTitle(c.title)
        setStep(1)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'بارگذاری پیش‌نویس ناموفق بود.'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [draftId, backend])

  const patchData = useCallback((updater: (prev: ContractData) => ContractData) => {
    dirtyRef.current = true
    setData((prev) => updater(prev))
    setSaveState('dirty')
  }, [])

  // Autosave (debounced) — never loses data on refresh once a draft exists.
  useEffect(() => {
    if (!contract) return
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (!dirtyRef.current) return
    setSaveState('saving')
    const timer = window.setTimeout(async () => {
      try {
        const updated = await backend.updateContract(contract.id, { data, title: title || contract.title })
        setContract(updated)
        dirtyRef.current = false
        setSaveState('saved')
      } catch {
        setSaveState('error')
      }
    }, 1100)
    return () => window.clearTimeout(timer)
  }, [data, title, contract, backend])

  const ensureDraft = async (): Promise<Contract> => {
    if (contract) return contract
    const chosenTitle = data.project.title || templateBySlug(data.template_slug).title
    const created = await backend.createContract({ templateSlug: data.template_slug, title: chosenTitle, data })
    setContract(created)
    setTitle(created.title)
    dirtyRef.current = false
    setSaveState('saved')
    return created
  }

  const goNext = async () => {
    setError('')
    if (step === 0) {
      try {
        await ensureDraft()
        setStep(1)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'ساخت پیش‌نویس ناموفق بود.')
      }
      return
    }
    if (step === 1) {
      if (data.parties.second.name.trim().length < 3) {
        setError('نام طرف دوم قرارداد را وارد کنید.')
        return
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.parties.second.email)) {
        setError('ایمیل معتبر طرف دوم الزام است.')
        return
      }
    }
    setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }

  const saveNow = async () => {
    try {
      const draft = await ensureDraft()
      const updated = await backend.updateContract(draft.id, { data, title: title || draft.title })
      setContract(updated)
      dirtyRef.current = false
      setSaveState('saved')
      toast('پیش‌نویس ذخیره شد.', 'ok')
    } catch (err) {
      setSaveState('error')
      setError(err instanceof Error ? err.message : 'ذخیره ناموفق بود.')
    }
  }

  const submit = async () => {
    const issues = validateContract(data)
    if (issues.length > 0) {
      setError(issues[0].message)
      setStep(issues[0].step)
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const draft = await ensureDraft()
      await backend.updateContract(draft.id, {
        data: { ...data, project: { ...data.project, title: data.project.title || draft.title } },
        title: data.project.title || title || draft.title,
        status: 'awaiting_verification',
      })
      toast('قرارداد ثبت شد. اکنون احراز هویت را تکمیل کنید.', 'ok')
      navigate(`/verification?contract=${draft.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت قرارداد ناموفق بود.')
    } finally {
      setSubmitting(false)
    }
  }

  const previewContract: Contract = useMemo(
    () =>
      contract ?? {
        id: 'preview',
        reference: 'پیش‌نمایش',
        owner_id: user?.profile.id ?? '',
        template_slug: data.template_slug,
        title: data.project.title || templateBySlug(data.template_slug).title,
        status: 'draft',
        version: 1,
        data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        completed_at: null,
        document_hash: null,
      },
    [contract, data, user],
  )

  if (loading) {
    return <div className="skeleton h-64 w-full" />
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12.5px] text-accent">ساخت قرارداد</p>
          <h1 className="mt-1 text-xl font-bold sm:text-2xl">
            {data.project.title || templateBySlug(data.template_slug).title}
          </h1>
          <p className="mt-1 text-[11.5px] text-muted">
            {contract ? (
              <>
                شماره پیش‌نویس: <span className="font-mono">{contract.reference}</span>
              </>
            ) : (
              'پس از انتخاب نوع قرارداد، پیش‌نویس خودکار ساخته می‌شود.'
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SaveIndicator state={saveState} />
          <Button variant="secondary" size="sm" icon={Save} onClick={saveNow}>
            ذخیره پیش‌نویس
          </Button>
        </div>
      </div>

      <Card className="p-4 sm:p-5">
        <Stepper steps={STEPS} current={step} />
      </Card>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      {/* Step 0 — template */}
      {step === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CONTRACT_TEMPLATES.map((t) => {
            const Icon = ICONS[t.icon] ?? FileText
            const active = t.slug === data.template_slug
            return (
              <button
                key={t.slug}
                onClick={() => {
                  setData(emptyContractData(t.slug, user?.profile ?? null))
                  setSaveState('dirty')
                }}
                className={cn(
                  'rounded-2xl border p-4 text-right transition-all',
                  active ? 'border-accent/50 bg-accent/[0.08]' : 'border-white/[0.07] bg-[#191613] hover:border-white/20',
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn('flex size-10 items-center justify-center rounded-xl border', active ? 'border-accent/40 bg-accent/15 text-accent' : 'border-white/10 text-ink-2')}>
                    <Icon className="size-[18px]" />
                  </span>
                  {active ? <CheckCircle2 className="size-4 text-accent" /> : null}
                </div>
                <p className="mt-3 text-[13.5px] font-bold">{t.title}</p>
                <p className="mt-1 text-[12px] leading-6 text-ink-2">{t.description}</p>
              </button>
            )
          })}
        </div>
      ) : null}

      {/* Step 1 — parties */}
      {step === 1 ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Users className="size-4" />
              </span>
              <div>
                <p className="text-[13.5px] font-medium">طرف اول (شما)</p>
                <p className="text-[11px] text-muted">اطلاعات از پروفایل شما خوانده می‌شود.</p>
              </div>
            </div>
            <div className="space-y-3">
              <Field label="نام کامل">
                <Input value={data.parties.first.name} readOnly className="opacity-70" />
              </Field>
              <Field label="ایمیل">
                <Input value={data.parties.first.email} readOnly dir="ltr" className="opacity-70" />
              </Field>
              <Field label="عنوان در قرارداد">
                <Input
                  value={data.parties.first.title}
                  onChange={(e) => patchData((d) => ({ ...d, parties: { ...d.parties, first: { ...d.parties.first, title: e.target.value } } }))}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-xl bg-white/[0.06] text-ink-2">
                <Users className="size-4" />
              </span>
              <div>
                <p className="text-[13.5px] font-medium">طرف دوم</p>
                <p className="text-[11px] text-muted">پس از تأیید شما، دعوت‌نامه برای این ایمیل ارسال می‌شود.</p>
              </div>
            </div>
            <div className="space-y-3">
              <Field label="نام کامل" required>
                <Input
                  value={data.parties.second.name}
                  onChange={(e) => patchData((d) => ({ ...d, parties: { ...d.parties, second: { ...d.parties.second, name: e.target.value } } }))}
                  placeholder="مثلاً رضا کریمی"
                />
              </Field>
              <Field label="ایمیل" required hint="دعوت‌نامه فقط برای همین ایمیل معتبر است.">
                <Input
                  dir="ltr"
                  value={data.parties.second.email}
                  onChange={(e) => patchData((d) => ({ ...d, parties: { ...d.parties, second: { ...d.parties.second, email: e.target.value } } }))}
                  placeholder="name@example.com"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="شماره تماس">
                  <Input
                    dir="ltr"
                    value={data.parties.second.phone}
                    onChange={(e) => patchData((d) => ({ ...d, parties: { ...d.parties, second: { ...d.parties.second, phone: toLatinDigits(e.target.value) } } }))}
                    placeholder="09120000000"
                  />
                </Field>
                <Field label="عنوان در قرارداد">
                  <Input
                    value={data.parties.second.title}
                    onChange={(e) => patchData((d) => ({ ...d, parties: { ...d.parties, second: { ...d.parties.second, title: e.target.value } } }))}
                  />
                </Field>
              </div>
            </div>
            <div className="mt-4">
              <InfoNote>
                مدارک هویتی طرف دوم هرگز برای شما نمایش داده نمی‌شود؛ فقط نتیجه احراز هویت (تأیید یا رد) قابل مشاهده است.
              </InfoNote>
            </div>
          </Card>
        </div>
      ) : null}

      {/* Step 2 — project */}
      {step === 2 ? (
        <Card className="space-y-4">
          <Field label="عنوان پروژه" required>
            <Input
              value={data.project.title}
              onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, title: e.target.value } }))}
              placeholder="مثلاً طراحی هویت بصری برند آرتا"
            />
          </Field>
          <Field label="شرح پروژه" required hint="حداقل ۲۰ نویسه؛ اهداف و انتظارات اصلی را بنویسید.">
            <Textarea
              value={data.project.description}
              onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, description: e.target.value } }))}
              placeholder="هدف پروژه، مخاطب و انتظارات کلی…"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="دامنه کار">
              <Textarea
                value={data.project.scope}
                onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, scope: e.target.value } }))}
                placeholder="چه کارهایی انجام می‌شود و چه کارهایی خارج از دامنه است…"
              />
            </Field>
            <Field label="تحویل‌شدنی‌ها" required>
              <Textarea
                value={data.project.deliverables}
                onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, deliverables: e.target.value } }))}
                placeholder="فایل وکتور، PDF راهنما، نسخه‌های شبکه اجتماعی…"
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="تعداد بازبینی" hint="مراحل بازبینی رایگان">
              <Input
                dir="ltr"
                inputMode="numeric"
                value={data.project.revisions}
                onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, revisions: toLatinDigits(e.target.value) } }))}
              />
            </Field>
            <Field label="تاریخ شروع">
              <Input
                type="date"
                dir="ltr"
                value={data.project.start_date}
                onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, start_date: e.target.value } }))}
              />
            </Field>
            <Field label="مهلت تحویل" required>
              <Input
                type="date"
                dir="ltr"
                value={data.project.deadline}
                onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, deadline: e.target.value } }))}
              />
            </Field>
          </div>
          <Field label="توضیحات تکمیلی">
            <Textarea
              value={data.project.notes}
              onChange={(e) => patchData((d) => ({ ...d, project: { ...d.project, notes: e.target.value } }))}
              placeholder="هر نکته دیگری که باید در سند بیاید…"
            />
          </Field>
        </Card>
      ) : null}

      {/* Step 3 — financial */}
      {step === 3 ? (
        <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="مبلغ کل قرارداد" required>
                <Input
                  dir="ltr"
                  inputMode="numeric"
                  value={data.financial.amount || ''}
                  onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, amount: Number(toLatinDigits(e.target.value).replace(/\D/g, '')) || 0 } }))}
                  placeholder="50000000"
                />
              </Field>
              <Field label="واحد پول">
                <Select
                  value={data.financial.currency}
                  onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, currency: e.target.value as 'IRT' | 'IRR' } }))}
                >
                  <option value="IRT">تومان</option>
                  <option value="IRR">ریال</option>
                </Select>
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="پیش‌پرداخت">
                <Input
                  dir="ltr"
                  inputMode="numeric"
                  value={data.financial.deposit || ''}
                  onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, deposit: Number(toLatinDigits(e.target.value).replace(/\D/g, '')) || 0 } }))}
                  placeholder="20000000"
                />
              </Field>
              <Field label="هزینه‌های جانبی">
                <Input
                  dir="ltr"
                  inputMode="numeric"
                  value={data.financial.extra || ''}
                  onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, extra: Number(toLatinDigits(e.target.value).replace(/\D/g, '')) || 0 } }))}
                  placeholder="0"
                />
              </Field>
            </div>
            <Field label="روش پرداخت">
              <Input
                value={data.financial.method}
                onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, method: e.target.value } }))}
              />
            </Field>
            <Field label="شرایط پرداخت">
              <Textarea
                value={data.financial.terms}
                onChange={(e) => patchData((d) => ({ ...d, financial: { ...d.financial, terms: e.target.value } }))}
              />
            </Field>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="label mb-0">اقساط</span>
                <Button
                  variant="ghost"
                  size="sm"
                  icon={Plus}
                  onClick={() =>
                    patchData((d) => ({
                      ...d,
                      financial: {
                        ...d.financial,
                        installments: [...d.financial.installments, { label: `قسط ${d.financial.installments.length + 1}`, amount: 0, due: '' }],
                      },
                    }))
                  }
                >
                  افزودن قسط
                </Button>
              </div>
              <div className="space-y-2">
                {data.financial.installments.map((row, i) => (
                  <div key={i} className="grid gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-2.5 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                    <Input
                      placeholder="شرح"
                      value={row.label}
                      onChange={(e) =>
                        patchData((d) => {
                          const installments = [...d.financial.installments]
                          installments[i] = { ...row, label: e.target.value }
                          return { ...d, financial: { ...d.financial, installments } }
                        })
                      }
                    />
                    <Input
                      dir="ltr"
                      inputMode="numeric"
                      placeholder="مبلغ"
                      value={row.amount || ''}
                      onChange={(e) =>
                        patchData((d) => {
                          const installments = [...d.financial.installments]
                          installments[i] = { ...row, amount: Number(toLatinDigits(e.target.value).replace(/\D/g, '')) || 0 }
                          return { ...d, financial: { ...d.financial, installments } }
                        })
                      }
                    />
                    <Input
                      type="date"
                      dir="ltr"
                      value={row.due}
                      onChange={(e) =>
                        patchData((d) => {
                          const installments = [...d.financial.installments]
                          installments[i] = { ...row, due: e.target.value }
                          return { ...d, financial: { ...d.financial, installments } }
                        })
                      }
                    />
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="حذف قسط"
                      onClick={() =>
                        patchData((d) => ({
                          ...d,
                          financial: { ...d.financial, installments: d.financial.installments.filter((_, idx) => idx !== i) },
                        }))
                      }
                    >
                      <Trash2 className="size-4 text-danger" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="h-fit">
            <p className="text-[13px] font-medium">خلاصه مالی</p>
            <div className="mt-3 space-y-2 text-[12.5px]">
              <div className="flex justify-between">
                <span className="text-muted">مبلغ کل</span>
                <span>{money(data.financial.amount, data.financial.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">پیش‌پرداخت</span>
                <span>{money(data.financial.deposit, data.financial.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">جمع اقساط</span>
                <span>
                  {money(
                    data.financial.installments.reduce((s, i) => s + (Number(i.amount) || 0), 0),
                    data.financial.currency,
                  )}
                </span>
              </div>
              <div className="divider my-3" />
              <div className="flex justify-between font-medium">
                <span>باقی‌مانده بدون قسط</span>
                <span className={remainingAmount(data) > 0 ? 'text-warn' : 'text-ok'}>{money(remainingAmount(data), data.financial.currency)}</span>
              </div>
              {remainingAmount(data) > 0 ? (
                <InfoNote tone="warn">
                  مبلغی بدون قسط باقی مانده است. برای شفافیت بیشتر، اقساط را کامل کنید.
                </InfoNote>
              ) : (
                <InfoNote tone="ok">اقساط با مبلغ کل هم‌خوان است.</InfoNote>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* Step 4 — clauses */}
      {step === 4 ? (
        <div className="space-y-3">
          <InfoNote>
            متن بندها از کتابخانه حقوقی قابل مدیریت در پنل ادمین می‌آید. پیمانو توصیه حقوقی ارائه نمی‌دهد؛ متن نهایی را
            متناسب با پروژه خود بازبینی کنید.
          </InfoNote>
          {data.clauses.map((clause, i) => (
            <Card key={clause.slug} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-7 items-center justify-center rounded-lg bg-white/[0.05] text-[11px] text-muted">{faNum(i + 1)}</span>
                  <p className="text-[13px] font-medium">{clause.title}</p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-[11.5px] text-muted">
                  <input
                    type="checkbox"
                    checked={clause.enabled}
                    onChange={(e) =>
                      patchData((d) => ({
                        ...d,
                        clauses: d.clauses.map((c) => (c.slug === clause.slug ? { ...c, enabled: e.target.checked } : c)),
                      }))
                    }
                    className="size-4 rounded border-white/20 bg-transparent accent-[#FF784D]"
                  />
                  درج در قرارداد
                </label>
              </div>
              {clause.enabled ? (
                <Textarea
                  className="mt-3 text-[12.5px] leading-7"
                  value={clause.body}
                  onChange={(e) =>
                    patchData((d) => ({
                      ...d,
                      clauses: d.clauses.map((c) => (c.slug === clause.slug ? { ...c, body: e.target.value } : c)),
                    }))
                  }
                />
              ) : null}
            </Card>
          ))}
        </div>
      ) : null}

      {/* Step 5 — preview */}
      {step === 5 ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.07] bg-[#191613] p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="accent">پیش‌نمایش سند</Badge>
              <Badge>{faNum(data.clauses.filter((c) => c.enabled).length)} بند فعال</Badge>
              <Badge>{money(data.financial.amount, data.financial.currency)}</Badge>
            </div>
            <Button size="sm" icon={Send} loading={submitting} onClick={submit}>
              ثبت نهایی و ادامه احراز هویت
            </Button>
          </div>
          <ContractDocument contract={previewContract} />
        </div>
      ) : null}

      {/* Nav */}
      <div className="sticky bottom-16 z-20 flex items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-[#161311]/95 p-2.5 backdrop-blur lg:bottom-4">
        <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} icon={ArrowRight}>
          مرحله قبل
        </Button>
        <div className="flex items-center gap-2">
          <span className="hidden text-[11px] text-muted sm:block">مرحله {faNum(step + 1)} از {faNum(STEPS.length)}</span>
          {step < STEPS.length - 1 ? (
            <Button onClick={goNext} icon={ArrowLeft}>
              مرحله بعد
            </Button>
          ) : (
            <Button onClick={submit} loading={submitting} icon={Check}>
              تأیید و ثبت
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

function SaveIndicator({ state }: { state: SaveState }) {
  const map: Record<SaveState, { label: string; icon: typeof Cloud; className: string }> = {
    idle: { label: 'آماده', icon: Cloud, className: 'text-muted' },
    dirty: { label: 'تغییرات ذخیره نشده', icon: AlertCircle, className: 'text-warn' },
    saving: { label: 'در حال ذخیره…', icon: Loader2, className: 'text-ink-2' },
    saved: { label: 'ذخیره شد', icon: CheckCircle2, className: 'text-ok' },
    error: { label: 'خطا در ذخیره', icon: CloudOff, className: 'text-danger' },
  }
  const { label, icon: Icon, className } = map[state]
  return (
    <span className={cn('hidden items-center gap-1.5 text-[11.5px] sm:flex', className)}>
      <Icon className={cn('size-3.5', state === 'saving' && 'animate-spin')} />
      {label}
    </span>
  )
}
