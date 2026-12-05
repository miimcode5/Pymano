import { MailCheck } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { InfoNote } from '../../components/ui'
import { AuthLayout } from './AuthLayout'

export default function VerifyEmail() {
  const location = useLocation() as { state?: { email?: string } }
  const email = location.state?.email ?? 'ایمیل شما'

  return (
    <AuthLayout title="تأیید ایمیل" subtitle="برای فعال‌سازی حساب، پیوند ارسال‌شده را باز کنید.">
      <div className="space-y-4">
        <div className="flex flex-col items-center rounded-2xl border border-warn/25 bg-warn/[0.06] p-6 text-center">
          <MailCheck className="size-9 text-warn" />
          <p className="mt-3 text-[14px] font-medium">ایمیل تأیید ارسال شد</p>
          <p className="mt-1 text-[12.5px] leading-7 text-ink-2">
            پیوند تأیید به <span className="font-mono">{email}</span> ارسال شد. پس از باز کردن پیوند، وارد حساب خود شوید.
          </p>
        </div>
        <InfoNote>
          اگر ایمیل را نمی‌بینید، پوشه هرزنامه را بررسی کنید. در حالت اتصال به Supabase، تنظیمات Site URL و Redirect URLs
          باید دامنه انتشار سایت را شامل شود.
        </InfoNote>
        <Link to="/auth/login" className="btn-primary w-full">
          بازگشت به صفحه ورود
        </Link>
      </div>
    </AuthLayout>
  )
}
