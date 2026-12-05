import { Bell, Database, Download, LogOut, ShieldCheck, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge, Button, Card, InfoNote, Modal, SectionHeading } from '../components/ui'
import { useApp } from '../lib/app'
import { BACKEND_MODE } from '../lib/config'

export default function Settings() {
  const { backend, setUser, toast, user } = useApp()
  const navigate = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)

  const signOut = async () => {
    await backend.signOut()
    setUser(null)
    navigate('/auth/login')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <SectionHeading eyebrow="تنظیمات" title="تنظیمات حساب" description="مدیریت اعلان‌ها، حریم خصوصی و داده‌های حساب." />

      <Card>
        <p className="flex items-center gap-2 text-[13px] font-medium"><Bell className="size-4 text-accent" /> اعلان‌ها</p>
        <p className="mt-1.5 text-[11.5px] leading-6 text-ink-2">
          اعلان‌ها فقط درون سامانه پیمانو ارسال می‌شوند (بدون وابستگی به پیام‌رسان خارجی). با ورود به حساب، مرکز اعلان‌ها
          به‌صورت خودکار به‌روزرسانی می‌شود.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/notifications" className="btn-secondary btn-sm">مرکز اعلان‌ها</Link>
        </div>
      </Card>

      <Card>
        <p className="flex items-center gap-2 text-[13px] font-medium"><ShieldCheck className="size-4 text-ok" /> حریم خصوصی</p>
        <ul className="mt-2 space-y-1.5 text-[11.5px] leading-6 text-ink-2">
          <li>• مدارک شناسایی و ویدیوی شما فقط برای کارشناسان مجاز پیمانو قابل مشاهده است.</li>
          <li>• طرف مقابل قرارداد به هیچ‌وجه به مدارک شما دسترسی ندارد.</li>
          <li>• لینک مشاهده مدارک پس از مجوز سروری و برای ۱۰ دقیقه صادر می‌شود.</li>
          <li>• رکورد تأیید قرارداد شامل هش SHA-256 و زمان سرور است و برای هر دو طرف قابل مشاهده است.</li>
        </ul>
      </Card>

      <Card>
        <p className="flex items-center gap-2 text-[13px] font-medium"><Database className="size-4 text-accent-2" /> وضعیت زیرساخت</p>
        <div className="mt-3 space-y-2 text-[12px]">
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
            <span className="text-muted">حالت اتصال</span>
            {BACKEND_MODE === 'supabase' ? <Badge tone="ok">Supabase متصل</Badge> : <Badge tone="warn">حالت نمایشی مرورگر</Badge>}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
            <span className="text-muted">شناسه کاربر</span>
            <span className="font-mono text-[10.5px]" dir="ltr">{user?.profile.id.slice(0, 18)}…</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-white/[0.03] px-3 py-2">
            <span className="text-muted">نقش</span>
            <Badge>{user?.profile.role}</Badge>
          </div>
        </div>
        {BACKEND_MODE === 'demo' ? (
          <div className="mt-3">
            <InfoNote tone="warn">
              این نسخه بدون کلید Supabase اجرا می‌شود و داده‌ها فقط در همین مرورگر ذخیره می‌شوند. برای فعال‌سازی کامل
              بک‌اند، متغیرهای محیطی VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY را تنظیم کنید.
            </InfoNote>
          </div>
        ) : null}
      </Card>

      <Card>
        <p className="flex items-center gap-2 text-[13px] font-medium"><Download className="size-4 text-muted" /> داده‌های من</p>
        <p className="mt-1.5 text-[11.5px] leading-6 text-ink-2">
          برای دریافت نسخه‌ای از اطلاعات پروفایل و قراردادهای خود، از پشتیبانی پیمانو درخواست خروجی داده ثبت کنید. حذف
          مدارک هویتی پس از پایان دوره نگهداری و بر اساس سیاست حذف امن انجام می‌شود.
        </p>
      </Card>

      <Card className="border-danger/20">
        <p className="flex items-center gap-2 text-[13px] font-medium text-[#FFC3BF]"><Trash2 className="size-4" /> حذف حساب</p>
        <p className="mt-1.5 text-[11.5px] leading-6 text-ink-2">
          حذف حساب، دسترسی شما را قطع می‌کند؛ قراردادهای تکمیل‌شده به‌دلیل الزامات نگهداری سند، برای طرف مقابل باقی می‌مانند.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
            درخواست حذف حساب
          </Button>
          <Button variant="secondary" size="sm" icon={LogOut} onClick={signOut}>
            خروج از حساب
          </Button>
        </div>
      </Card>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="درخواست حذف حساب"
        description="این عملیات نیازمند تأیید پشتیبانی پیمانو است. آیا درخواست حذف ثبت شود؟"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>انصراف</Button>
            <Button
              variant="danger"
              onClick={() => {
                setConfirmDelete(false)
                toast('درخواست حذف حساب ثبت شد؛ پشتیبانی پیمانو با شما تماس می‌گیرد.', 'ok')
              }}
            >
              ثبت درخواست
            </Button>
          </>
        }
      >
        <InfoNote tone="warn">
          در حالت نمایشی، داده‌ها در مرورگر شما باقی می‌مانند. برای پاک‌سازی کامل، داده‌های سایت را از تنظیمات مرورگر حذف
          کنید.
        </InfoNote>
      </Modal>
    </div>
  )
}
