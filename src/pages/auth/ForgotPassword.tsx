import { MailCheck, Send } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, ErrorNote, Field, InfoNote, Input } from '../../components/ui'
import { useApp } from '../../lib/app'
import { AuthLayout } from './AuthLayout'

export default function ForgotPassword() {
  const { backend } = useApp()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await backend.sendPasswordReset(email)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال ایمیل بازیابی ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="بازیابی گذرواژه"
      subtitle="ایمیل حساب خود را وارد کنید تا پیوند بازیابی برای شما ارسال شود."
      footer={
        <p className="text-center text-[13px] text-ink-2">
          <Link to="/auth/login" className="text-accent hover:underline">
            بازگشت به ورود
          </Link>
        </p>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl border border-ok/25 bg-ok/[0.07] p-6 text-center">
            <MailCheck className="size-9 text-ok" />
            <p className="mt-3 text-[14px] font-medium">پیوند بازیابی ارسال شد</p>
            <p className="mt-1 text-[12.5px] leading-7 text-ink-2">
              اگر <span className="font-mono">{email}</span> در سامانه ثبت شده باشد، ایمیل بازیابی گذرواژه برای شما ارسال
              می‌شود. پیوند تا ۶۰ دقیقه معتبر است.
            </p>
          </div>
          <InfoNote>ایمیل‌ها توسط سرویس احراز هویت Supabase ارسال می‌شوند و به سرویس بیرونی متصل نیستند.</InfoNote>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          <Field label="ایمیل" required>
            <Input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" />
          </Field>
          <Button type="submit" className="w-full" loading={loading} icon={Send}>
            ارسال پیوند بازیابی
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
