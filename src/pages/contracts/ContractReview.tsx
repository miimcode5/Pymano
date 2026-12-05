import { Download, FileDown, FileText, Lock, PenLine, Printer, ShieldCheck, XCircle } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ContractDocument } from '../../components/ContractDocument'
import { Badge, Button, Card, ErrorNote, InfoNote, Spinner, StatusBadge } from '../../components/ui'
import { useApp } from '../../lib/app'
import { exportContractDocx } from '../../lib/docx'
import { faDateTime, money } from '../../lib/format'
import { exportElementToPdf } from '../../lib/pdf'
import type { Contract, ContractSignature } from '../../lib/types'

export default function ContractReview() {
  const { id = '' } = useParams()
  const { backend, user, toast } = useApp()
  const [contract, setContract] = useState<Contract | null>(null)
  const [signatures, setSignatures] = useState<ContractSignature[]>([])
  const [consent, setConsent] = useState(false)
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState<'sign' | 'pdf' | 'docx' | null>(null)
  const [error, setError] = useState('')
  const sheetRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const c = await backend.contract(id)
      setContract(c)
      if (c) setSignatures(await backend.signatures(c.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'بارگذاری ناموفق بود.')
    } finally {
      setLoading(false)
    }
  }, [backend, id])

  useEffect(() => {
    void load()
  }, [load])

  const sign = async () => {
    if (!contract) return
    setWorking('sign')
    setError('')
    try {
      const result = await backend.signContract(contract.id)
      setContract(result.contract)
      setSignatures(result.signatures)
      toast(result.contract.status === 'completed' ? 'قرارداد تکمیل و قفل شد.' : 'تأیید شما ثبت شد؛ در انتظار طرف مقابل.', 'ok')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ثبت تأیید ناموفق بود.')
    } finally {
      setWorking(null)
    }
  }

  const downloadPdf = async () => {
    if (!contract || !sheetRef.current) return
    setWorking('pdf')
    try {
      await exportElementToPdf(sheetRef.current, `${contract.reference}-peymano.pdf`)
      toast('فایل PDF ساخته شد.', 'ok')
    } catch {
      toast('ساخت PDF ناموفق بود؛ از نسخه چاپی استفاده کنید.', 'error')
    } finally {
      setWorking(null)
    }
  }

  const downloadDocx = async () => {
    if (!contract) return
    setWorking('docx')
    try {
      await exportContractDocx(contract, signatures)
      toast('فایل DOCX ساخته شد.', 'ok')
    } catch {
      toast('ساخت DOCX ناموفق بود.', 'error')
    } finally {
      setWorking(null)
    }
  }

  if (loading) return <Spinner label="در حال آماده‌سازی سند…" />
  if (!contract) {
    return (
      <Card>
        <p className="text-[13px]">قرارداد یافت نشد.</p>
        <Link to="/contracts" className="btn-secondary btn-sm mt-3">
          بازگشت
        </Link>
      </Card>
    )
  }

  const myRole = contract.data.parties.first.user_id === user?.profile.id ? 'first' : contract.data.parties.second.user_id === user?.profile.id ? 'second' : null
  const mySignature = signatures.find((s) => s.role === myRole && s.version === contract.version)
  const firstSig = signatures.find((s) => s.role === 'first' && s.version === contract.version)
  const secondSig = signatures.find((s) => s.role === 'second' && s.version === contract.version)
  const canSign = Boolean(myRole) && !mySignature && ['awaiting_approval', 'partially_approved'].includes(contract.status)
  const completed = contract.status === 'completed'

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={contract.status} />
            <Badge tone="neutral">نسخه {contract.version}</Badge>
            {completed ? (
              <Badge tone="ok">
                <Lock className="size-3" /> قفل‌شده
              </Badge>
            ) : null}
          </div>
          <h1 className="mt-2 text-xl font-bold sm:text-2xl">بازبینی و تأیید نهایی</h1>
          <p className="mt-1 text-[11.5px] text-muted">
            {contract.reference} · {money(contract.data.financial.amount, contract.data.financial.currency)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={FileDown} loading={working === 'pdf'} onClick={downloadPdf}>
            دانلود PDF
          </Button>
          <Button size="sm" variant="secondary" icon={Download} loading={working === 'docx'} onClick={downloadDocx}>
            دانلود DOCX
          </Button>
          <Link to={`/contracts/${contract.id}/print`} target="_blank">
            <Button size="sm" variant="ghost" icon={Printer}>
              نسخه چاپی
            </Button>
          </Link>
        </div>
      </div>

      {error ? <ErrorNote>{error}</ErrorNote> : null}

      <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
        <div ref={sheetRef}>
          <ContractDocument contract={contract} signatures={signatures} />
        </div>

        <div className="space-y-4">
          <Card>
            <p className="mb-3 flex items-center gap-2 text-[13px] font-medium">
              <ShieldCheck className="size-4 text-accent" /> وضعیت تأیید طرفین
            </p>
            <div className="space-y-2">
              {(['first', 'second'] as const).map((role) => {
                const sig = role === 'first' ? firstSig : secondSig
                const name = contract.data.parties[role].name || '—'
                return (
                  <div key={role} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium">{name}</span>
                      {sig ? <Badge tone="ok">تأیید شد</Badge> : <Badge tone="warn">در انتظار</Badge>}
                    </div>
                    <p className="mt-1 text-[10.5px] text-muted">{role === 'first' ? 'طرف اول' : 'طرف دوم'}</p>
                    {sig ? (
                      <>
                        <p className="mt-1 text-[10.5px] text-muted">{faDateTime(sig.signed_at)}</p>
                        <p className="mt-1 break-all font-mono text-[9px] text-muted/80">{sig.document_hash.slice(0, 32)}…</p>
                      </>
                    ) : null}
                  </div>
                )
              })}
            </div>
            {contract.document_hash ? (
              <div className="mt-3 rounded-xl bg-black/30 p-2.5">
                <p className="text-[10px] text-muted">اثر انگشت SHA-256 نسخه</p>
                <p className="mt-1 break-all font-mono text-[9.5px] text-ink-2">{contract.document_hash}</p>
              </div>
            ) : null}
          </Card>

          {completed ? (
            <InfoNote tone="ok">
              این نسخه نهایی و تغییرناپذیر است. برای اصلاح مفاد، نسخه جدید ساخته می‌شود و هر دو طرف باید مجدداً تأیید کنند.
            </InfoNote>
          ) : canSign ? (
            <Card>
              <p className="mb-2 text-[13px] font-medium">تأیید الکترونیکی شما</p>
              <p className="mb-3 text-[11.5px] leading-6 text-ink-2">
                با تأیید، اعلام می‌کنید متن کامل این نسخه را خوانده‌اید و با آن موافق‌اید. زمان تأیید توسط سرور ثبت می‌شود و
                پس از آن نسخه قفل خواهد شد.
              </p>
              <label className="flex items-start gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3 text-[11.5px] leading-6">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 size-4 rounded border-white/20 bg-transparent accent-[#FF784D]"
                />
                <span>
                  متن قرارداد، مبالغ و بندها را بررسی کردم و با آن موافقم. می‌دانم این تأیید جایگزین امضای دستی نیست و
                  اعتبار حقوقی آن باید متناسب با حوزه قضایی بررسی شود.
                </span>
              </label>
              <Button className="mt-3 w-full" icon={PenLine} disabled={!consent} loading={working === 'sign'} onClick={sign}>
                تأیید و امضای الکترونیکی
              </Button>
            </Card>
          ) : mySignature ? (
            <InfoNote tone="ok">تأیید شما برای نسخه {contract.version} ثبت شده است. منتظر تأیید طرف مقابل بمانید.</InfoNote>
          ) : (
            <InfoNote tone="warn">
              {!myRole ? (
                'شما طرف این قرارداد نیستید.'
              ) : (
                <>
                  مرحله تأیید نهایی زمانی فعال می‌شود که احراز هویت هر دو طرف تأیید شده باشد.{' '}
                  <Link to="/verification" className="text-accent underline">
                    وضعیت احراز هویت
                  </Link>
                </>
              )}
            </InfoNote>
          )}

          <Card>
            <p className="mb-2 flex items-center gap-2 text-[12.5px] font-medium">
              <FileText className="size-3.5 text-accent" /> یادداشت حقوقی
            </p>
            <p className="text-[11px] leading-6 text-muted">
              پیمانو رکورد تأیید الکترونیکی (شناسه کاربر، زمان سرور، هش سند و نسخه رضایت‌نامه) را نگهداری می‌کند و
              جایگزین مشاوره حقوقی نیست. پیش از استناد به سند، متن قرارداد و روش امضا را با مشاور حقوقی بررسی کنید.
            </p>
          </Card>

          {contract.status === 'rejected' ? (
            <div className="flex items-start gap-2 rounded-2xl border border-danger/25 bg-danger/10 p-3 text-[11.5px] text-[#FFC3BF]">
              <XCircle className="mt-0.5 size-4 shrink-0" />
              این قرارداد رد شده است. برای ادامه با پشتیبانی پیمانو تماس بگیرید.
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
