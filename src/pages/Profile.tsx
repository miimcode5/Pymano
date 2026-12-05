import { AtSign, Calendar, Check, MapPin, Phone, Save, Shuffle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { PixelAvatar } from '../components/Avatar'
import { Badge, Button, Card, ErrorNote, Field, InfoNote, Input, SectionHeading, StatusBadge } from '../components/ui'
import { useApp } from '../lib/app'
import { faDate, toLatinDigits } from '../lib/format'
import { avatarSpec } from '../lib/avatar'

export default function Profile() {
  const { user, backend, refresh, toast } = useApp()
  const [form, setForm] = useState({ first_name: '', last_name: '', phone: '', city: '', avatar_seed: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    setForm({
      first_name: user.profile.first_name,
      last_name: user.profile.last_name,
      phone: user.profile.phone,
      city: user.profile.city,
      avatar_seed: user.profile.avatar_seed,
    })
  }, [user])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      await backend.updateProfile({
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: toLatinDigits(form.phone).replace(/\D/g, ''),
        city: form.city.trim(),
        avatar_seed: form.avatar_seed,
      })
      await refresh()
      toast('پروفایل به‌روزرسانی شد.', 'ok')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ذخیره ناموفق بود.')
    } finally {
      setSaving(false)
    }
  }

  const shuffle = () => {
    const spec = avatarSpec(form.avatar_seed + Math.random().toString(36).slice(2, 6))
    setForm((f) => ({ ...f, avatar_seed: `${f.avatar_seed.split('-')[0]}-${spec.primary}${Math.random().toString(36).slice(2, 6)}` }))
  }

  const identity = user?.identity
  const verification = user?.verification

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <SectionHeading eyebrow=" حساب کاربری" title="پروفایل من" description="اطلاعات عمومی و آواتار پیکسلی شما." />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <Card>
          <div className="flex flex-col items-center text-center">
            <PixelAvatar seed={form.avatar_seed || user?.profile.avatar_seed || 'peymano'} size={96} ring />
            <p className="mt-3 text-[14px] font-medium">{user?.profile.full_name}</p>
            <p className="mt-0.5 text-[11.5px] text-muted" dir="ltr">{user?.profile.email}</p>
            <div className="mt-3 flex items-center gap-2">
              <StatusBadge status={verification?.status ?? identity?.verification_status ?? 'not_started'} />
              <Badge>{user?.profile.role === 'user' ? 'کاربر' : 'مدیر'}</Badge>
            </div>
            <Button variant="secondary" size="sm" icon={Shuffle} className="mt-4" onClick={shuffle}>
              آواتار جدید
            </Button>
            <p className="mt-2 text-[10.5px] leading-5 text-muted">
              آواتار پیکسلی از شناسه یکتای شما تولید می‌شود و تزئینی است؛ هرگز به‌عنوان مدرک هویت استفاده نمی‌شود.
            </p>
          </div>
          <div className="divider" />
          <div className="space-y-2 text-[11.5px] text-ink-2">
            <p className="flex items-center gap-2"><Calendar className="size-3.5 text-muted" /> عضویت: {faDate(user?.profile.created_at)}</p>
            <p className="flex items-center gap-2"><AtSign className="size-3.5 text-muted" /> شناسه کاربری: <span className="font-mono text-[10px]">{user?.profile.id.slice(0, 8)}…</span></p>
            {identity?.legal_name ? <p className="flex items-center gap-2"><Check className="size-3.5 text-ok" /> نام حقوقی ثبت‌شده: {identity.legal_name}</p> : null}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            {error ? <div className="mb-4"><ErrorNote>{error}</ErrorNote></div> : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="نام">
                <Input value={form.first_name} onChange={(e) => setForm((f) => ({ ...f, first_name: e.target.value }))} />
              </Field>
              <Field label="نام خانوادگی">
                <Input value={form.last_name} onChange={(e) => setForm((f) => ({ ...f, last_name: e.target.value }))} />
              </Field>
              <Field label="شماره موبایل">
                <Input dir="ltr" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} placeholder="09120000000" />
              </Field>
              <Field label="شهر">
                <Input value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} placeholder="تهران" />
              </Field>
            </div>
            <Button className="mt-4" icon={Save} loading={saving} onClick={save}>
              ذخیره تغییرات
            </Button>
          </Card>

          <Card>
            <p className="text-[13px] font-medium">اطلاعات هویتی</p>
            {identity?.legal_name ? (
              <div className="mt-3 space-y-2 text-[12px]">
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">نام حقوقی</span>
                  <span>{identity.legal_name}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">کد ملی</span>
                  <span dir="ltr" className="font-mono text-[11.5px]">
                    {identity.verification_status === 'approved' ? identity.national_id.replace(/\d(?=\d{3})/g, '•') : '••••••••••'}
                  </span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">تاریخ تولد</span>
                  <span>{identity.birth_date ? faDate(identity.birth_date) : '—'}</span>
                </div>
                <div className="flex items-start justify-between gap-4 rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="shrink-0 text-muted">نشانی</span>
                  <span className="text-left">{identity.address || '—'}</span>
                </div>
              </div>
            ) : (
              <div className="mt-3">
                <InfoNote>اطلاعات هویتی هنوز تکمیل نشده است.</InfoNote>
                <Link to="/onboarding/identity" className="btn-secondary btn-sm mt-3">
                  <MapPin className="size-3.5" /> تکمیل اطلاعات هویتی
                </Link>
              </div>
            )}
            <p className="mt-3 text-[10.5px] leading-5 text-muted">
              پس از تأیید احراز هویت، کد ملی قابل ویرایش نیست؛ برای تغییر باید فرایند احراز هویت مجدد انجام شود.
            </p>
          </Card>

          <Card>
            <p className="text-[13px] font-medium">امنیت حساب</p>
            <p className="mt-1.5 text-[11.5px] leading-6 text-ink-2">
              گذرواژه‌ها در Supabase Auth نگهداری می‌شوند و پیمانو به مقدار آن‌ها دسترسی ندارد. برای تغییر گذرواژه از
              مسیر بازیابی استفاده کنید.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link to="/auth/forgot-password" className="btn-secondary btn-sm">
                <Phone className="size-3.5" /> بازیابی گذرواژه
              </Link>
              <Link to="/settings" className="btn-ghost btn-sm">
                تنظیمات حساب
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
