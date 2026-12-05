import { Home, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui'
import { LogoMark } from '../components/Logo'

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 text-center">
      <LogoMark className="h-12 opacity-80" />
      <p className="mt-6 font-display text-[64px] font-black leading-none text-white/10">۴۰۴</p>
      <h1 className="mt-2 text-xl font-bold">این صفحه پیدا نشد</h1>
      <p className="mt-2 max-w-sm text-[13px] leading-7 text-ink-2">
        ممکن است نشانی را اشتباه وارد کرده باشید یا این صفحه جابه‌جا شده باشد.
      </p>
      <div className="mt-6 flex gap-2">
        <Link to="/" className="btn-primary">
          <Home className="size-4" /> صفحه اصلی
        </Link>
        <Link to="/dashboard" className="btn-secondary">
          <Search className="size-4" /> داشبورد
        </Link>
      </div>
      <Button variant="ghost" className="mt-4" onClick={() => window.history.back()}>
        بازگشت به صفحه قبل
      </Button>
    </div>
  )
}
