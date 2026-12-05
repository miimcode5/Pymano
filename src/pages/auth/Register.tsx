import { UserPlus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, ErrorNote, Field, Input } from '../../components/ui'
import { useApp } from '../../lib/app'
import { digitsOnly } from '../../lib/format'
import { AuthLayout } from './AuthLayout'

export default function Register() {
  const { backend, setUser, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = params.get('next') ?? ''
  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' })
  const [accepted, setAccepted] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (form.fullName.trim().split(/\s+/).length < 2) {
      setError('نام و نام خانوادگی را کامل وارد کنید.')
      return
    }
    if (form.password.length < 8) {
      setError('گذرواژه باید حداقل ۸ نویسه باشد.')
      return
    }
    if (form.password !== form.confirm) {
      setError('گذرواژه و تکرار آن یکسان نیستند.')
      return
    }
    if (!accepted) {
      setError('پذیرش قوانین و سیاست حریم خصوصی الزامی است.')
      return
    }
    setLoading(true)
    try {
      const result = await backend.signUp({
        email: form.email,
        password: form.password,
        fullName: form.fullName,
        phone: digitsOnly(form.phone),
      })
      if (result.needsEmailConfirmation) {
        navigate('/auth/verify', { replace: true, state: { email: form.email } })
        return
      }
      const session = await backend.currentUser()
      setUser(session)
      toast('حساب شما ساخته شد. اطلاعات هویتی را تکمیل کنید.', 'ok')
      navigate(next || '/onboarding/identity', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت‌نام ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="ساخت حساب پیمانو"
      subtitle="پس از ثبت‌نام، اطلاعات هویتی خود را تکمیل و آواتار پیکسلی اختصاصی دریافت می‌کنید."
      footer={
        <p className="text-center text-[13px] text-ink-2">
          قبلاً ثبت‌نام کرده‌اید؟{' '}
          <Link to="/auth/login" className="text-accent hover:underline">
            ورود
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Field label="نام و نام خانوادگی" required>
          <Input placeholder="مثلاً سارا محمدی" value={form.fullName} onChange={set('fullName')} required autoComplete="name" />
        </Field>
        <Field label="ایمیل" required>
          <Input type="email" dir="ltr" placeholder="name@example.com" value={form.email} onChange={set('email')} required autoComplete="email" />
        </Field>
        <Field label="شماره موبایل" hint="برای هماهنگی‌های قرارداد استفاده می‌شود.">
          <Input dir="ltr" inputMode="numeric" placeholder="09120000000" value={form.phone} onChange={set('phone')} autoComplete="tel" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="گذرواژه" required>
            <Input type="password" dir="ltr" value={form.password} onChange={set('password')} required autoComplete="new-password" />
          </Field>
          <Field label="تکرار گذرواژه" required>
            <Input type="password" dir="ltr" value={form.confirm} onChange={set('confirm')} required autoComplete="new-password" />
          </Field>
        </div>
        <label className="flex items-start gap-2.5 text-[12px] leading-6 text-ink-2">
          <input
            type="checkbox"
            checked={accepted}
            onChange={(e) => setAccepted(e.target.checked)}
            className="mt-1 size-4 rounded border-white/20 bg-transparent accent-[#FF784D]"
          />
          <span>
            <Link to="/" className="text-accent hover:underline">قوانین استفاده</Link> و{' '}
            <Link to="/" className="text-accent hover:underline">سیاست حریم خصوصی</Link> پیمانو را می‌پذیرم و تأیید می‌کنم که
            اطلاعات واردشده صحیح است.
          </span>
        </label>
        <Button type="submit" className="w-full" loading={loading} icon={UserPlus}>
          ساخت حساب
        </Button>
      </form>
    </AuthLayout>
  )
}
