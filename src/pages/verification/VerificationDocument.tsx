import { ArrowLeft, ArrowRight, ImagePlus, RefreshCw, Trash2, UploadCloud } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, ErrorNote, Field, InfoNote, ProgressBar, Select, Stepper } from '../../components/ui'
import { MAX_UPLOAD_MB } from '../../lib/config'
import { faNum } from '../../lib/format'
import { verificationDraft } from '../../lib/verificationDraft'

const STEPS = ['مقدمه و رضایت', 'بارگذاری مدرک', 'ویدیوی احراز هویت', 'ارسال و بررسی']

function FileSlot({
  label,
  file,
  onChange,
  hint,
  required,
}: {
  label: string
  file: File | null
  onChange: (file: File | null) => void
  hint?: string
  required?: boolean
}) {
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const pick = (input: File | null) => {
    setError('')
    if (!input) return
    if (!/^image\/(jpeg|png|webp|heic)$/.test(input.type)) {
      setError('فقط تصویر JPG، PNG یا WEBP پذیرفته می‌شود.')
      return
    }
    if (input.size > MAX_UPLOAD_MB * 1024 * 1024) {
      setError(`حجم فایل نباید بیشتر از ${faNum(MAX_UPLOAD_MB)} مگابایت باشد.`)
      return
    }
    onChange(input)
  }

  return (
    <div>
      <p className="label">
        {label}
        {required ? <span className="mr-1 text-accent">*</span> : null}
      </p>
      {preview ? (
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/30">
          <img src={preview} alt={label} className="max-h-56 w-full object-contain" />
          <div className="flex items-center justify-between gap-2 border-t border-white/[0.07] px-3 py-2">
            <span className="truncate text-[11px] text-muted" dir="ltr">
              {file?.name}
            </span>
            <div className="flex gap-1.5">
              <label className="btn-secondary btn-sm cursor-pointer">
                <RefreshCw className="size-3.5" /> تغییر
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => pick(e.target.files?.[0] ?? null)}
                />
              </label>
              <Button size="sm" variant="ghost" onClick={() => onChange(null)} aria-label="حذف فایل">
                <Trash2 className="size-3.5 text-danger" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/[0.15] bg-white/[0.02] px-4 py-8 text-center transition-colors hover:border-accent/40 hover:bg-accent/[0.04]">
          <UploadCloud className="size-6 text-accent" />
          <span className="text-[12.5px] font-medium">انتخاب تصویر</span>
          <span className="text-[11px] text-muted">{hint ?? `JPG یا PNG — حداکثر ${faNum(MAX_UPLOAD_MB)} مگابایت`}</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0] ?? null)} />
        </label>
      )}
      {error ? <p className="mt-1.5 text-[11.5px] text-danger">{error}</p> : null}
    </div>
  )
}

export default function VerificationDocument() {
  const navigate = useNavigate()
  const [front, setFront] = useState<File | null>(verificationDraft.front)
  const [back, setBack] = useState<File | null>(verificationDraft.back)
  const [type, setType] = useState<'national_id' | 'passport'>(verificationDraft.documentType)
  const [error, setError] = useState('')

  if (!verificationDraft.challenge) {
    return (
      <div className="mx-auto max-w-3xl">
        <InfoNote tone="warn">
          جلسه احراز هویت یافت نشد یا منقضی شده است. لطفاً از ابتدا شروع کنید.
        </InfoNote>
        <Button className="mt-3" onClick={() => navigate('/verification')} icon={ArrowRight}>
          بازگشت به مقدمه
        </Button>
      </div>
    )
  }

  const next = () => {
    if (!front) {
      setError('تصویر روی مدرک شناسایی الزامی است.')
      return
    }
    if (type === 'national_id' && !back) {
      setError('برای کارت ملی، تصویر پشت کارت نیز الزامی است.')
      return
    }
    verificationDraft.front = front
    verificationDraft.back = type === 'national_id' ? back : null
    verificationDraft.documentType = type
    navigate('/verification/video')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <p className="text-[12.5px] text-accent">مرحله ۲ از ۴</p>
        <h1 className="mt-1.5 text-2xl font-bold">بارگذاری مدرک شناسایی</h1>
        <p className="mt-2 text-[13.5px] leading-7 text-ink-2">
          تصویری واضح و بدون بازتاب انتخاب کنید؛ همه چهار گوشه مدرک باید مشخص باشد. این تصاویر فقط برای بررسی هویت استفاده
          می‌شوند.
        </p>
      </div>

      <Card>
        <div className="mb-5 space-y-3">
          <Stepper steps={STEPS} current={1} />
          <ProgressBar value={45} />
        </div>

        {error ? <div className="mb-4"><ErrorNote>{error}</ErrorNote></div> : null}

        <Field label="نوع مدرک" required>
          <Select value={type} onChange={(e) => setType(e.target.value as 'national_id' | 'passport')}>
            <option value="national_id">کارت ملی (هوشمند)</option>
            <option value="passport">پاسپورت</option>
          </Select>
        </Field>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <FileSlot
            label={type === 'national_id' ? 'روی کارت ملی' : 'صفحه مشخصات پاسپورت'}
            required
            file={front}
            onChange={setFront}
            hint="JPG، PNG یا WEBP — حداکثر ۱۲ مگابایت"
          />
          {type === 'national_id' ? (
            <FileSlot label="پشت کارت ملی" required file={back} onChange={setBack} hint="پشت کارت باید خوانا باشد" />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] px-4 py-8 text-center">
              <ImagePlus className="size-6 text-muted" />
              <p className="text-[11.5px] text-muted">برای پاسپورت، تصویر دوم لازم نیست.</p>
            </div>
          )}
        </div>

        <div className="mt-4">
          <InfoNote>
            فایل‌ها در فضای خصوصی ذخیره می‌شوند و فقط پس از ارسال نهایی، کارشناس مجاز می‌تواند آن‌ها را ببیند. پیش از ارسال
            می‌توانید تصاویر را تغییر دهید.
          </InfoNote>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => navigate('/verification')} icon={ArrowRight}>
            مرحله قبل
          </Button>
          <Button onClick={next} icon={ArrowLeft}>
            ادامه به ضبط ویدیو
          </Button>
        </div>
      </Card>
    </div>
  )
}
