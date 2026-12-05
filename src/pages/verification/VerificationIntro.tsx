import { ArrowLeft, Camera, Check, FileText, Fingerprint, Lock, ShieldCheck, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Badge, Button, Card, ErrorNote, InfoNote, ProgressBar, StatusBadge, Stepper } from '../../components/ui'
import { useApp } from '../../lib/app'
import { faDateTime } from '../../lib/format'
import { verificationDraft } from '../../lib/verificationDraft'

const STEPS = ['مقدمه و رضایت', 'بارگذاری مدرک', 'ویدیوی احراز هویت', 'ارسال و بررسی']

export default function VerificationIntro() {
  const { user, backend, toast } = useApp()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const contractId = params.get('contract')
  const [consent, setConsent] = useState(false)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')

  const verification = user?.verification
  const approved = verification?.status === 'approved'
  const hasProfile = Boolean(user?.identity?.legal_name)

  const start = async () => {
    if (!consent) {
      setError('برای ادامه، رضایت آگاهانه الزامی است.')
      return
    }
    setStarting(true)
    setError('')
    try {
      const challenge = await backend.createChallenge(contractId)
      verificationDraft.documentType = 'national_id'
      verificationDraft.contractId = contractId
      verificationDraft.challenge = challenge.challenge
      verificationDraft.challengeExpiresAt = challenge.expiresAt
      verificationDraft.consent = true
      verificationDraft.front = null
      verificationDraft.back = null
      verificationDraft.video = null
      toast('عبارت چالش شما ساخته شد.', 'ok')
      navigate('/verification/document')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت چالش ناموفق بود.')
    } finally {
      setStarting(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-[12.5px] text-accent">احراز هویت</p>
        <h1 className="mt-1.5 text-2xl font-bold">تأیید هویت حرفه‌ای</h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-7 text-ink-2">
          برای باز شدن مرحله تأیید نهایی قرارداد، لازم است هویت شما توسط کارشناس انسانی پیمانو بررسی شود. این فرایند دو
          مرحله دارد و کمتر از ۵ دقیقه زمان می‌برد.
        </p>
      </div>

      {!hasProfile ? (
        <InfoNote tone="warn">
          ابتدا اطلاعات هویتی خود را تکمیل کنید.{' '}
          <Link to="/onboarding/identity" className="text-accent underline">
            تکمیل اطلاعات هویتی
          </Link>
        </InfoNote>
      ) : null}

      {verification ? (
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11.5px] text-muted">آخرین درخواست</p>
              <p className="mt-1 font-mono text-[12.5px]">{verification.reference}</p>
            </div>
            <StatusBadge status={verification.status} />
            <div className="text-[11.5px] text-muted">
              ارسال: {verification.submitted_at ? faDateTime(verification.submitted_at) : '—'}
            </div>
            <Link to="/verification/status">
              <Button size="sm" variant="secondary" icon={ArrowLeft}>
                مشاهده وضعیت
              </Button>
            </Link>
          </div>
          {verification.decision_reason && ['rejected', 'resubmission_required'].includes(verification.status) ? (
            <div className="mt-3">
              <InfoNote tone="warn">دلیل کارشناس: {verification.decision_reason}</InfoNote>
            </div>
          ) : null}
        </Card>
      ) : null}

      {approved ? (
        <InfoNote tone="ok">
          احراز هویت شما تأیید شده است. اکنون می‌توانید طرف دوم قرارداد را دعوت کنید و وارد مرحله تأیید نهایی شوید.
        </InfoNote>
      ) : null}

      <Card>
        <div className="mb-5">
          <Stepper steps={STEPS} current={0} />
          <div className="mt-4">
            <ProgressBar value={hasProfile ? 20 : 10} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: FileText, title: 'مدرک شناسایی', body: 'کارت ملی (پشت و رو) یا پاسپورت با کیفیت خوانا.' },
            { icon: Camera, title: 'ویدیوی کوتاه', body: 'خواندن عبارت یکتا مقابل دوربین، بدون ویرایش.' },
            { icon: ShieldCheck, title: 'بررسی انسانی', body: 'تصمیم نهایی توسط کارشناس مجاز پیمانو.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <item.icon className="size-5 text-accent" />
              <p className="mt-2.5 text-[12.5px] font-medium">{item.title}</p>
              <p className="mt-1 text-[11.5px] leading-6 text-ink-2">{item.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
          <p className="mb-2 flex items-center gap-2 text-[12.5px] font-medium">
            <Lock className="size-4 text-ok" /> چه اطلاعاتی جمع‌آوری می‌شود و چگونه نگهداری می‌شود؟
          </p>
          <ul className="space-y-1.5 text-[11.5px] leading-6 text-ink-2">
            <li>• تصویر مدرک شناسایی و ویدیوی خواندن عبارت، فقط برای بررسی هویت شما.</li>
            <li>• فایل‌ها در فضای خصوصی Supabase Storage ذخیره می‌شوند؛ دسترسی عمومی وجود ندارد.</li>
            <li>• مشاهده مدارک تنها پس از مجوز سروری و از طریق لینک امضاشده کوتاه‌مدت (۱۰ دقیقه) ممکن است.</li>
            <li>• طرف مقابل قرارداد هیچ دسترسی‌ای به مدارک و ویدیوی شما ندارد.</li>
            <li>• عبارت چالش یکتا است، پس از ۳۰ دقیقه منقضی می‌شود و برای درخواست بعدی بازاستفاده نمی‌شود.</li>
            <li>• تشخیص چهره خودکار انجام نمی‌شود؛ تصمیم نهایی انسانی است.</li>
          </ul>
        </div>

        {error ? <div className="mt-4"><ErrorNote>{error}</ErrorNote></div> : null}

        <label className="mt-4 flex items-start gap-2.5 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-[11.5px] leading-6">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 size-4 rounded border-white/20 bg-transparent accent-[#FF784D]"
          />
          <span>
            رضایت می‌دهم پیمانو اطلاعات هویتی، تصویر مدرک و ویدیوی من را برای بررسی احراز هویت پردازش کند. می‌دانم نتیجه
            ممکن است تأیید، رد یا درخواست ارسال مجدد باشد و در صورت رد، دلیل به من نمایش داده می‌شود.
          </span>
        </label>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <Fingerprint className="size-3.5" /> عبارت چالش پس از پذیرش رضایت ساخته می‌شود.
          </div>
          <Button onClick={start} loading={starting} disabled={!hasProfile} icon={ArrowLeft}>
            {approved ? 'شروع درخواست جدید' : 'شروع احراز هویت'}
          </Button>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Badge>
          <UserRound className="size-3" /> اطلاعات شما فقط برای کارشناسان مجاز
        </Badge>
        <Badge tone="ok">
          <Check className="size-3" /> فضای خصوصی مدارک
        </Badge>
      </div>
    </div>
  )
}
