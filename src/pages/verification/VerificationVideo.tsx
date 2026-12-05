import {
  ArrowRight,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Mic,
  RefreshCw,
  Send,
  Square,
  Video,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, ErrorNote, InfoNote, ProgressBar, Spinner, Stepper } from '../../components/ui'
import { useApp } from '../../lib/app'
import { CHALLENGE_TTL_MINUTES, MAX_VIDEO_SECONDS } from '../../lib/config'
import { duration, faNum, toFa } from '../../lib/format'
import { resetDraft, verificationDraft } from '../../lib/verificationDraft'

const STEPS = ['مقدمه و رضایت', 'بارگذاری مدرک', 'ویدیوی احراز هویت', 'ارسال و بررسی']

export default function VerificationVideo() {
  const { backend, toast, refresh } = useApp()
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const startedAt = useRef(0)
  const timerRef = useRef<number | null>(null)

  const [permission, setPermission] = useState<'idle' | 'granted' | 'denied'>('idle')
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [recorded, setRecorded] = useState<Blob | null>(null)
  const [recordedUrl, setRecordedUrl] = useState('')
  const [recordedDuration, setRecordedDuration] = useState(0)
  const [challenge, setChallenge] = useState(verificationDraft.challenge)
  const [expiresAt, setExpiresAt] = useState(verificationDraft.challengeExpiresAt)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
  }, [])

  useEffect(() => {
    return () => {
      stopStream()
      if (recordedUrl) URL.revokeObjectURL(recordedUrl)
    }
  }, [stopStream, recordedUrl])

  if (!verificationDraft.front) {
    return (
      <div className="mx-auto max-w-3xl">
        <InfoNote tone="warn">ابتدا مرحله بارگذاری مدرک شناسایی را کامل کنید.</InfoNote>
        <Button className="mt-3" onClick={() => navigate('/verification/document')} icon={ArrowRight}>
          بازگشت به بارگذاری مدرک
        </Button>
      </div>
    )
  }

  const requestCamera = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
        audio: true,
      })
      streamRef.current = stream
      setPermission('granted')
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => undefined)
      }
      if (!('MediaRecorder' in window)) {
        setError('مرورگر شما ضبط ویدیو را پشتیبانی نمی‌کند. از Chrome یا Firefox جدید استفاده کنید.')
      }
    } catch {
      setPermission('denied')
      setError('دسترسی به دوربین و میکروفون داده نشد. دسترسی را از تنظیمات مرورگر فعال کنید.')
    }
  }

  const startRecording = () => {
    if (!streamRef.current) return
    setError('')
    setRecorded(null)
    if (recordedUrl) URL.revokeObjectURL(recordedUrl)
    setRecordedUrl('')
    chunksRef.current = []
    const mimeCandidates = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4']
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m))
    const recorder = new MediaRecorder(streamRef.current, mimeType ? { mimeType } : undefined)
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data)
    }
    recorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'video/webm' })
      setRecorded(blob)
      setRecordedDuration(Date.now() - startedAt.current)
      setRecordedUrl(URL.createObjectURL(blob))
    }
    recorder.start(1000)
    recorderRef.current = recorder
    startedAt.current = Date.now()
    setElapsed(0)
    setRecording(true)
    timerRef.current = window.setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt.current) / 1000)
      setElapsed(seconds)
      if (seconds >= MAX_VIDEO_SECONDS) stopRecording()
    }, 250)
  }

  const stopRecording = () => {
    recorderRef.current?.stop()
    recorderRef.current = null
    setRecording(false)
    if (timerRef.current) window.clearInterval(timerRef.current)
    timerRef.current = null
  }

  const regenerateChallenge = async () => {
    try {
      const fresh = await backend.createChallenge(verificationDraft.contractId)
      verificationDraft.challenge = fresh.challenge
      verificationDraft.challengeExpiresAt = fresh.expiresAt
      setChallenge(fresh.challenge)
      setExpiresAt(fresh.expiresAt)
      toast('عبارت چالش جدید ساخته شد.', 'ok')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ساخت عبارت جدید ناموفق بود.')
    }
  }

  const submit = async () => {
    if (!recorded) {
      setError('ابتدا ویدیوی خود را ضبط کنید.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      const request = await backend.submitVerification({
        contractId: verificationDraft.contractId,
        documentType: verificationDraft.documentType,
        documentFront: verificationDraft.front as File,
        documentBack: verificationDraft.back,
        video: recorded,
        videoDurationMs: recordedDuration,
        challenge,
        challengeExpiresAt: expiresAt,
        consent: true,
      })
      stopStream()
      resetDraft()
      await refresh()
      toast(`درخواست شما ثبت شد: ${request.reference}`, 'ok')
      navigate('/verification/status')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ارسال درخواست ناموفق بود.')
    } finally {
      setSubmitting(false)
    }
  }

  const expired = expiresAt ? new Date(expiresAt).getTime() < Date.now() : false

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-[12.5px] text-accent">مرحله ۳ از ۴</p>
        <h1 className="mt-1.5 text-2xl font-bold">ویدیوی احراز هویت</h1>
        <p className="mt-2 max-w-2xl text-[13.5px] leading-7 text-ink-2">
          عبارت زیر را با صدای واضح و رو به دوربین بخوانید. ویدیو باید یک برداشت پیوسته و بدون ویرایش باشد.
        </p>
      </div>

      <Card>
        <div className="mb-5 space-y-3">
          <Stepper steps={STEPS} current={2} />
          <ProgressBar value={70} />
        </div>

        {/* Challenge */}
        <div className="rounded-2xl border border-accent/25 bg-accent/[0.07] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11.5px] text-accent-2">
              <Mic className="size-3.5" /> عبارت چالش شما (یکتا)
            </p>
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <Clock className="size-3.5" />
              {expired ? 'منقضی شده' : `اعتبار: ${faNum(CHALLENGE_TTL_MINUTES)} دقیقه`}
            </span>
          </div>
          <p className="mt-2 font-display text-lg font-bold leading-relaxed text-ink">{challenge}</p>
          {expired ? (
            <Button size="sm" className="mt-2" icon={RefreshCw} onClick={regenerateChallenge}>
              دریافت عبارت جدید
            </Button>
          ) : null}
        </div>

        {error ? <div className="mt-4"><ErrorNote>{error}</ErrorNote></div> : null}

        {/* Camera area */}
        <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
              {permission === 'granted' && !recorded ? (
                <video ref={videoRef} muted playsInline className="aspect-video w-full object-cover" />
              ) : recorded && recordedUrl ? (
                <video src={recordedUrl} controls playsInline className="aspect-video w-full object-cover" />
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 text-center">
                  {permission === 'denied' ? <CameraOff className="size-8 text-danger" /> : <Camera className="size-8 text-muted" />}
                  <p className="text-[12px] text-muted">
                    {permission === 'denied' ? 'دسترسی به دوربین مسدود است.' : 'برای شروع، دسترسی دوربین و میکروفون را فعال کنید.'}
                  </p>
                  <Button size="sm" icon={Camera} onClick={requestCamera}>
                    فعال‌سازی دوربین
                  </Button>
                </div>
              )}

              {recording ? (
                <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-danger/90 px-2.5 py-1 text-[11px] font-medium text-white">
                  <span className="size-1.5 animate-pulse rounded-full bg-white" />
                  {duration(elapsed * 1000)}
                </div>
              ) : null}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!recording ? (
                <Button icon={Video} onClick={startRecording} disabled={permission !== 'granted'}>
                  {recorded ? 'ضبط مجدد' : 'شروع ضبط'}
                </Button>
              ) : (
                <Button variant="danger" icon={Square} onClick={stopRecording}>
                  پایان ضبط
                </Button>
              )}
              {recorded ? (
                <Button variant="secondary" icon={RefreshCw} onClick={() => { setRecorded(null); if (recordedUrl) URL.revokeObjectURL(recordedUrl); setRecordedUrl('') }}>
                  حذف و ضبط دوباره
                </Button>
              ) : null}
              <span className="text-[11px] text-muted">حداکثر {faNum(MAX_VIDEO_SECONDS)} ثانیه</span>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <p className="text-[12px] font-medium">نکات ضبط</p>
              <ul className="mt-2 space-y-1.5 text-[11.5px] leading-6 text-ink-2">
                <li>• در نور کافی و رو به دوربین ضبط کنید.</li>
                <li>• کل عبارت را کامل و شفاف بخوانید.</li>
                <li>• ویدیو را قطع، تدوین یا جایگزین نکنید.</li>
                <li>• صدای محیط را تا حد امکان کم کنید.</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5">
              <p className="text-[12px] font-medium">وضعیت</p>
              <div className="mt-2 space-y-1.5 text-[11.5px] text-ink-2">
                <p className="flex items-center justify-between">
                  <span>مدرک بارگذاری‌شده</span>
                  <CheckCircle2 className="size-3.5 text-ok" />
                </p>
                <p className="flex items-center justify-between">
                  <span>عبارت چالش</span>
                  <span className="text-ok">آماده</span>
                </p>
                <p className="flex items-center justify-between">
                  <span>ویدیو</span>
                  {recorded ? <span className="text-ok">{duration(recordedDuration)}</span> : <span className="text-warn">ضبط نشده</span>}
                </p>
              </div>
            </div>

            {permission === 'granted' && !recorded ? (
              <div className="rounded-2xl border border-warn/20 bg-warn/[0.06] p-3 text-[11px] leading-6 text-[#FFDCA6]">
                میکروفون فعال است. پس از پایان ضبط، پیش‌نمایش را بررسی و سپس ارسال کنید.
              </div>
            ) : null}
          </div>
        </div>

        {submitting && !recorded ? null : submitting ? <Spinner label="در حال بارگذاری مدارک و ویدیو…" /> : null}

        <div className="mt-5 flex items-center justify-between gap-3">
          <Button variant="ghost" onClick={() => { stopStream(); navigate('/verification/document') }} icon={ArrowRight}>
            مرحله قبل
          </Button>
          <Button onClick={submit} loading={submitting} disabled={!recorded} icon={Send}>
            ارسال برای بررسی
          </Button>
        </div>

        <p className="mt-3 text-[10.5px] leading-5 text-muted">
          با ارسال، درخواست شما در صف بررسی کارشناسان پیمانو قرار می‌گیرد. کد پیگیری پس از ثبت نمایش داده می‌شود. تشخیص
          چهره خودکار انجام نمی‌شود و تصمیم نهایی انسانی است. زمان ارسال {toFa(new Date().toLocaleTimeString('fa-IR'))} ثبت
          خواهد شد.
        </p>
      </Card>
    </div>
  )
}
