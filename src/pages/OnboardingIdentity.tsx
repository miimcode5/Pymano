import { ArrowLeft, IdCard, Info, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PixelAvatar } from '../components/Avatar'
import { Button, Card, ErrorNote, Field, InfoNote, Input, Stepper, Textarea } from '../components/ui'
import { useApp } from '../lib/app'
import { CONSENT_VERSION } from '../lib/config'
import { digitsOnly, toLatinDigits } from '../lib/format'

const STEPS = ['اطلاعات فردی', 'اطلاعات تماس', 'رضایت‌نامه']

export default function OnboardingIdentity() {
  const { user, backend, refresh, toast } = useApp()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [consent, setConsent] = useState(false)
  const [form, setForm] = useState({
    legalName: '',
    nationalId: '',
    birthDate: '',
    phone: '',
    address: '',
    postalCode: '',
  })

  useEffect(() => {
    if (!user) return
    setForm({
      legalName: user.identity?.legal_name || user.profile.full_name,
      nationalId: user.identity?.national_id || '',
      birthDate: user.identity?.birth_date || '',
      phone: user.identity?.phone || user.profile.phone || '',
      address: user.identity?.address || '',
      postalCode: user.identity?.postal_code || '',
    })
  }, [user])

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const validateStep = () => {
    if (step === 0) {
      if (form.legalName.trim().split(/\s+/).length < 2) return 'نام حقوقی کامل (نام و نام خانوادگی) را وارد کنید.'
      if (digitsOnly(form.nationalId).length !== 10) return 'کد ملی باید ۱۰ رقم باشد.'
      if (!form.birthDate) return 'تاریخ تولد را وارد کنید.'
      return ''
    }
    if (step === 1) {
      if (digitsOnly(form.phone).length !== 11) return 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.'
      if (form.address.trim().length < 10) return 'نشانی محل سکونت را کامل‌تر وارد کنید.'
      if (form.postalCode && digitsOnly(form.postalCode).length !== 10) return 'کد پستی باید ۱۰ رقم باشد.'
      return ''
    }
    if (!consent) return 'برای ادامه باید رضایت آگاهانه را تأیید کنید.'
    return ''
  }

  const next = () => {
    const message = validateStep()
    setError(message)
    if (!message) setStep((s) => Math.min(STEPS.length - 1, s + 1))
  }

  const submit = async () => {
    const message = validateStep()
    if (message) {
      setError(message)
      return
    }
    setSaving(true)
    setError('')
    try {
      await backend.saveIdentity({
        legalName: form.legalName.trim(),
        nationalId: digitsOnly(form.nationalId),
        birthDate: form.birthDate,
        phone: digitsOnly(form.phone),
        address: form.address.trim(),
        postalCode: digitsOnly(form.postalCode),
        consentVersion: CONSENT_VERSION,
      })
      await refresh()
      toast('اطلاعات هویتی ذخیره شد.', 'ok')
      navigate('/verification')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره اطلاعات ناموفق بود.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <p className="text-[12.5px] text-accent">تکمیل پروفایل</p>
        <h1 className="mt-1.5 text-2xl font-bold">اطلاعات هویتی شما</h1>
        <p className="mt-2 text-[13.5px] leading-7 text-ink-2">
          این اطلاعات برای صدور قرارداد و احراز هویت استفاده می‌شود و فقط برای کارشناسان مجاز پیمانو قابل مشاهده است.
        </p>
      </div>

      <div className="mb-5 flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-[#191613] p-4 sm:flex-row sm:items-center">
        <PixelAvatar seed={user?.profile.avatar_seed ?? 'peymano'} size={56} ring />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium">{user?.profile.full_name}</p>
          <p className="text-[11.5px] text-muted" dir="ltr">{user?.profile.email}</p>
        </div>
        <span className="chip">
          <IdCard className="size-3.5" /> آواتار پیکسلی شما
        </span>
      </div>

      <Card>
        <div className="mb-6">
          <Stepper steps={STEPS} current={step} />
        </div>

        {error ? <div className="mb-4"><ErrorNote>{error}</ErrorNote></div> : null}

        {step === 0 ? (
          <div className="space-y-4">
            <Field label="نام حقوقی کامل" required hint="همان‌طور که در مدرک شناسایی درج شده است.">
              <Input value={form.legalName} onChange={set('legalName')} placeholder="مثلاً سارا محمدی" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="کد ملی" required>
                <Input dir="ltr" inputMode="numeric" value={form.nationalId} onChange={(e) => setForm((f) => ({ ...f, nationalId: toLatinDigits(e.target.value) }))} placeholder="0000000000" maxLength={10} />
              </Field>
              <Field label="تاریخ تولد" required hint="میلادی؛ در سند به تاریخ شمسی نمایش داده می‌شود.">
                <Input type="date" dir="ltr" value={form.birthDate} onChange={set('birthDate')} />
              </Field>
            </div>
            <InfoNote>
              <span className="flex items-start gap-2">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                کد ملی تأییدشده قابل ویرایش نیست. برای تغییر آن، فرایند احراز هویت مجدد لازم است.
              </span>
            </InfoNote>
          </div>
        ) : null}

        {step === 1 ? (
          <div className="space-y-4">
            <Field label="شماره موبایل" required>
              <Input dir="ltr" inputMode="numeric" value={form.phone} onChange={set('phone')} placeholder="09120000000" maxLength={11} />
            </Field>
            <Field label="نشانی محل سکونت" required>
              <Textarea value={form.address} onChange={set('address')} placeholder="استان، شهر، خیابان، پلاک، واحد" />
            </Field>
            <Field label="کد پستی" hint="اختیاری، ۱۰ رقم">
              <Input dir="ltr" inputMode="numeric" value={form.postalCode} onChange={set('postalCode')} maxLength={10} />
            </Field>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[12.5px] leading-7 text-ink-2">
              <p className="mb-2 font-medium text-ink">چه اطلاعاتی جمع‌آوری می‌شود و چرا؟</p>
              <ul className="space-y-1.5">
                <li>• نام حقوقی، کد ملی و تاریخ تولد: برای درج صحیح اطلاعات طرفین در قرارداد و تطبیق با مدرک شناسایی.</li>
                <li>• شماره تماس و نشانی: برای درج در سند و هماهنگی اجرای قرارداد.</li>
                <li>• مدارک شناسایی و ویدیوی کوتاه: تنها برای احراز هویت و بررسی توسط کارشناس انسانی پیمانو.</li>
              </ul>
              <p className="mt-3">
                نحوه نگهداری: فایل‌ها در فضای خصوصی Supabase Storage با دسترسی محدود ذخیره می‌شوند و طرف مقابل قرارداد
                هیچ دسترسی‌ای به آن‌ها ندارد. لینک مشاهده مدارک کوتاه‌مدت و پس از مجوز سروری صادر می‌شود.
              </p>
            </div>

            <label className="flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[12.5px] leading-7">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 size-4 rounded border-white/20 bg-transparent accent-[#FF784D]"
              />
              <span>
                رضایت می‌دهم اطلاعات هویتی و مدارک من برای بررسی احراز هویت در پیمانو پردازش شود. می‌دانم بررسی نهایی توسط
                کارشناس انسانی انجام می‌شود و نتیجه ممکن است رد یا درخواست ارسال مجدد باشد.
              </span>
            </label>
          </div>
        ) : null}

        <div className="mt-7 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            مرحله قبل
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={next} icon={ArrowLeft}>
              مرحله بعد
            </Button>
          ) : (
            <Button onClick={submit} loading={saving} icon={Check}>
              ذخیره و ادامه احراز هویت
            </Button>
          )}
        </div>
      </Card>
    </div>
  )
}
