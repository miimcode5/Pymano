import { AlertTriangle, ArrowLeft, CheckCircle2, FileText, LogIn, ShieldCheck, UserPlus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LogoLockup } from '../components/Logo'
import { Badge, Button, Card, ErrorNote, InfoNote, Spinner } from '../components/ui'
import { useApp } from '../lib/app'
import { faDate, money } from '../lib/format'
import { templateTitles } from '../lib/templates'
import type { Contract, ContractInvitation } from '../lib/types'

const TITLES = templateTitles()

export default function InviteLanding() {
  const { token = '' } = useParams()
  const { backend, user, refresh, toast } = useApp()
  const navigate = useNavigate()
  const [invitation, setInvitation] = useState<ContractInvitation | null>(null)
  const [contract, setContract] = useState<Contract | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [accepting, setAccepting] = useState(false)

  useEffect(() => {
    let alive = true
    backend
      .invitationByToken(token)
      .then((result) => {
        if (!alive) return
        if (!result) {
          setError('این دعوت‌نامه معتبر نیست.')
          return
        }
        setInvitation(result.invitation)
        setContract(result.contract)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'بررسی دعوت‌نامه ناموفق بود.'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [backend, token])

  const accept = async () => {
    setAccepting(true)
    setError('')
    try {
      const updated = await backend.acceptInvitation(token)
      await refresh()
      toast('شما به این قرارداد پیوستید. اکنون احراز هویت را کامل کنید.', 'ok')
      navigate(`/verification?contract=${updated.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'پیوستن به قرارداد ناموفق بود.')
    } finally {
      setAccepting(false)
    }
  }

  const expired = invitation ? new Date(invitation.expires_at).getTime() < Date.now() : false
  const used = Boolean(invitation?.used_at)
  const revoked = Boolean(invitation?.revoked_at)
  const emailMismatch = Boolean(user && invitation && invitation.email && invitation.email !== user.profile.email)

  return (
    <div className="min-h-dvh bg-bg">
      <header className="border-b border-white/[0.06]">
        <div className="container-x flex items-center justify-between py-3.5">
          <Link to="/">
            <LogoLockup size="md" />
          </Link>
          {user ? (
            <Link to="/dashboard" className="btn-secondary btn-sm">
              داشبورد
            </Link>
          ) : (
            <Link to="/auth/login" className="btn-secondary btn-sm">
              ورود
            </Link>
          )}
        </div>
      </header>

      <main className="container-x max-w-2xl py-10">
        {loading ? (
          <Spinner label="در حال بررسی دعوت‌نامه…" />
        ) : error && !contract ? (
          <Card>
            <div className="flex flex-col items-center py-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-danger/10 text-danger">
                <AlertTriangle className="size-6" />
              </span>
              <p className="mt-4 font-display text-lg font-bold">دعوت‌نامه نامعتبر است</p>
              <p className="mt-2 max-w-sm text-[12.5px] leading-7 text-ink-2">{error}</p>
              <Link to="/" className="btn-secondary mt-5">
                بازگشت به پیمانو
              </Link>
            </div>
          </Card>
        ) : contract && invitation ? (
          <div className="space-y-4">
            <div>
              <p className="text-[12.5px] text-accent">دعوت به قرارداد</p>
              <h1 className="mt-1.5 text-2xl font-bold">شما به این قرارداد دعوت شده‌اید</h1>
              <p className="mt-2 text-[13px] leading-7 text-ink-2">
                طرف اول این قرارداد شما را به‌عنوان طرف دوم معرفی کرده است. برای مشاهده و تأیید سند، ابتدا هویت خود را احراز
                کنید.
              </p>
            </div>

            <Card>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="accent">{TITLES[contract.template_slug] ?? contract.template_slug}</Badge>
                <Badge>{contract.reference}</Badge>
                {used ? <Badge tone="danger">استفاده‌شده</Badge> : revoked ? <Badge tone="danger">لغوشده</Badge> : expired ? <Badge tone="warn">منقضی</Badge> : <Badge tone="ok">فعال</Badge>}
              </div>
              <h2 className="mt-3 text-[16px] font-bold">{contract.title}</h2>
              <div className="mt-3 grid gap-2 text-[12px] sm:grid-cols-2">
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">طرف اول</span>
                  <span>{contract.data.parties.first.name}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">نقش شما</span>
                  <span>{contract.data.parties.second.title || 'طرف دوم'}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">مبلغ قرارداد</span>
                  <span>{money(contract.data.financial.amount, contract.data.financial.currency)}</span>
                </div>
                <div className="flex justify-between rounded-xl bg-white/[0.03] px-3 py-2">
                  <span className="text-muted">اعتبار دعوت</span>
                  <span>{faDate(invitation.expires_at)}</span>
                </div>
              </div>

              {error ? <div className="mt-3"><ErrorNote>{error}</ErrorNote></div> : null}

              <div className="mt-4 space-y-2.5">
                {used ? (
                  <InfoNote tone="warn">این دعوت‌نامه قبلاً استفاده شده است. اگر به این قرارداد پیوسته‌اید، از داشبورد وارد شوید.</InfoNote>
                ) : revoked ? (
                  <InfoNote tone="warn">این دعوت‌نامه توسط طرف اول لغو شده است.</InfoNote>
                ) : expired ? (
                  <InfoNote tone="warn">مهلت این دعوت‌نامه به پایان رسیده است. از طرف اول بخواهید لینک جدید بسازد.</InfoNote>
                ) : !user ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      <Link to={`/auth/register?next=${encodeURIComponent(`/invite/${token}`)}`} className="btn-primary">
                        <UserPlus className="size-4" /> ثبت‌نام و پیوستن
                      </Link>
                      <Link to={`/auth/login?next=${encodeURIComponent(`/invite/${token}`)}`} className="btn-secondary">
                        <LogIn className="size-4" /> ورود
                      </Link>
                    </div>
                    <InfoNote>
                      دعوت‌نامه به ایمیل <span className="font-mono">{invitation.email || '—'}</span> صادر شده است؛ برای پیوستن با
                      همان ایمیل وارد شوید.
                    </InfoNote>
                  </>
                ) : emailMismatch ? (
                  <InfoNote tone="warn">
                    این دعوت‌نامه برای <span className="font-mono">{invitation.email}</span> صادر شده و با حساب فعلی شما
                    هم‌خوان نیست. با ایمیل مقصد وارد شوید.
                  </InfoNote>
                ) : contract.data.parties.second.user_id === user.profile.id ? (
                  <div className="flex flex-col gap-2">
                    <InfoNote tone="ok">شما عضو این قرارداد هستید.</InfoNote>
                    <Link to={`/contracts/${contract.id}`} className="btn-primary">
                      مشاهده قرارداد <ArrowLeft className="size-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3.5 text-[11.5px] leading-6 text-ink-2">
                      <p className="mb-1.5 flex items-center gap-1.5 font-medium text-ink">
                        <ShieldCheck className="size-3.5 text-ok" /> پس از پیوستن چه می‌شود؟
                      </p>
                      <ul className="space-y-1">
                        <li>• باید اطلاعات هویتی و مدارک شناسایی خود را تکمیل کنید.</li>
                        <li>• ویدیوی خواندن عبارت یکتا را ضبط می‌کنید.</li>
                        <li>• پس از تأیید کارشناس، سند نهایی برای تأیید هر دو طرف باز می‌شود.</li>
                        <li>• مدارک هویتی شما هرگز برای طرف اول نمایش داده نمی‌شود.</li>
                      </ul>
                    </div>
                    <Button className="w-full" icon={CheckCircle2} loading={accepting} onClick={accept}>
                      پیوستن به قرارداد و شروع احراز هویت
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            <div className="flex items-center justify-center gap-2 text-[11px] text-muted">
              <FileText className="size-3.5" />
              نسخه سند پس از احراز هویت هر دو طرف قابل مشاهده و تأیید است.
            </div>
          </div>
        ) : null}
      </main>
    </div>
  )
}
