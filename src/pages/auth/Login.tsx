import { Eye, EyeOff, LogIn } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, ErrorNote, Field, InfoNote, Input } from '../../components/ui'
import { useApp } from '../../lib/app'
import { BACKEND_MODE } from '../../lib/config'
import { AuthLayout } from './AuthLayout'

export default function Login() {
  const { backend, setUser, toast } = useApp()
  const navigate = useNavigate()
  const location = useLocation() as { state?: { from?: string } }
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const session = await backend.signIn({ email, password })
      setUser(session)
      toast('خوش آمدید!', 'ok')
      const next = session.identity?.verification_status === 'profile_incomplete' || !session.identity?.legal_name
        ? '/onboarding/identity'
        : location.state?.from ?? '/dashboard'
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ورود ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role: 'admin' | 'user') => {
    setEmail(role === 'admin' ? 'admin@peymano.ir' : 'admin@peymano.ir')
    setPassword('Peymano@1404')
  }

  return (
    <AuthLayout
      title="ورود به پیمانو"
      subtitle="برای ادامه ساخت قرارداد و مدیریت مدارک، وارد حساب خود شوید."
      footer={
        <p className="text-center text-[13px] text-ink-2">
          حساب کاربری ندارید؟{' '}
          <Link to="/auth/register" className="text-accent hover:underline">
            ثبت‌نام کنید
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <Field label="ایمیل" required>
          <Input
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="گذرواژه" required>
          <div className="relative">
            <Input
              type={show ? 'text' : 'password'}
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="pl-11"
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              aria-label={show ? 'پنهان کردن گذرواژه' : 'نمایش گذرواژه'}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between">
          <Link to="/auth/forgot-password" className="text-[12.5px] text-accent hover:underline">
            گذرواژه را فراموش کرده‌اید؟
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={loading} icon={LogIn}>
          ورود به حساب
        </Button>

        {BACKEND_MODE === 'demo' ? (
          <InfoNote tone="warn">
            <span className="block font-medium">حساب آزمایشی حالت نمایشی</span>
            <span className="mt-1 block text-[12px]">
              ایمیل <span className="font-mono">admin@peymano.ir</span> · گذرواژه <span className="font-mono">Peymano@1404</span>
            </span>
            <button type="button" onClick={() => fillDemo('admin')} className="mt-2 text-[12px] text-accent underline">
              پر کردن خودکار
            </button>
          </InfoNote>
        ) : null}
      </form>
    </AuthLayout>
  )
}
