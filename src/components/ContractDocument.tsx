import { faDate, faNum, money, toFa } from '../lib/format'
import { CONTRACT_STATUS_LABEL } from '../lib/flow'
import { templateTitles } from '../lib/templates'
import type { Contract, ContractSignature } from '../lib/types'

const TITLES = templateTitles()

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="mb-2 border-b border-[#e7e1d9] pb-1.5 font-display text-[13.5px] font-bold text-[#3a2f26]">{title}</h3>
      <div className="text-[11.5px] leading-[2.1] text-[#40372f]">{children}</div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-2 border-b border-dashed border-[#efe9e1] py-1.5 last:border-0">
      <span className="w-32 shrink-0 text-[11px] text-[#8d8074]">{label}</span>
      <span className="flex-1 text-[11.5px] text-[#3a3129]">{value || '—'}</span>
    </div>
  )
}

export function ContractDocument({
  contract,
  signatures = [],
  compact = false,
}: {
  contract: Contract
  signatures?: ContractSignature[]
  compact?: boolean
}) {
  const d = contract.data
  const first = d.parties.first
  const second = d.parties.second
  const installments = d.financial.installments.filter((i) => i.amount > 0)

  return (
    <article className="doc-sheet mx-auto w-full max-w-[820px] rounded-lg p-6 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.8)] sm:p-10">
      {/* Letterhead */}
      <header className="flex items-start justify-between gap-4 border-b-2 border-[#FF784D] pb-4">
        <div>
          <p className="font-display text-[19px] font-extrabold text-[#221b15]">قرارداد {TITLES[d.template_slug]?.replace('قرارداد ', '') ?? contract.title}</p>
          <p className="mt-1 text-[11px] text-[#8d8074]">
            شماره سند: <span className="font-mono">{contract.reference}</span> · نسخه {toFa(contract.version)} ·{' '}
            {faDate(contract.created_at)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <img src={`${import.meta.env.BASE_URL}logo/peymano-logo-dark.svg`} alt="پیمانو" className="h-7 w-auto" />
          <span className="text-[9.5px] tracking-[0.2em] text-[#a89a8c]">PEYMANO</span>
        </div>
      </header>

      <p className="mt-4 text-[11.5px] leading-[2.1] text-[#4a4038]">
        این قرارداد در تاریخ {faDate(contract.created_at)} در سامانه پیمانو میان طرفین زیر منعقد شد و موضوع آن{' '}
        <strong>{d.project.title || TITLES[d.template_slug]}</strong> است. طرفین با آگاهی کامل از مفاد، اجرای تعهدات زیر را
        می‌پذیرند.
      </p>

      <Section title="۱. طرفین قرارداد">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-[#eae3da] bg-[#fbf8f4] p-3">
            <p className="mb-1 text-[10.5px] font-bold text-[#8d8074]">طرف اول (کارفرما)</p>
            <p className="text-[12px] font-bold text-[#2a221b]">{first.name || '—'}</p>
            <p className="mt-1 text-[10.5px] text-[#6b6057]">{first.title || 'کارفرما'}</p>
            <p className="mt-1 text-[10.5px] text-[#6b6057]" dir="ltr">{first.email}</p>
            {first.phone ? <p className="text-[10.5px] text-[#6b6057]" dir="ltr">{toFa(first.phone)}</p> : null}
          </div>
          <div className="rounded-lg border border-[#eae3da] bg-[#fbf8f4] p-3">
            <p className="mb-1 text-[10.5px] font-bold text-[#8d8074]">طرف دوم (پیمانکار)</p>
            <p className="text-[12px] font-bold text-[#2a221b]">{second.name || 'در انتظار دعوت'}</p>
            <p className="mt-1 text-[10.5px] text-[#6b6057]">{second.title || 'پیمانکار'}</p>
            {second.email ? <p className="mt-1 text-[10.5px] text-[#6b6057]" dir="ltr">{second.email}</p> : null}
            {second.phone ? <p className="text-[10.5px] text-[#6b6057]" dir="ltr">{toFa(second.phone)}</p> : null}
          </div>
        </div>
      </Section>

      <Section title="۲. اطلاعات پروژه">
        <Row label="عنوان پروژه" value={d.project.title} />
        <Row label="شرح پروژه" value={d.project.description} />
        <Row label="دامنه کار" value={d.project.scope} />
        <Row label="تحویل‌شدنی‌ها" value={d.project.deliverables} />
        <Row label="تعداد بازبینی" value={d.project.revisions ? `${toFa(d.project.revisions)} مرحله` : '—'} />
        <Row label="تاریخ شروع" value={d.project.start_date ? faDate(d.project.start_date) : '—'} />
        <Row label="مهلت تحویل" value={d.project.deadline ? faDate(d.project.deadline) : '—'} />
        {d.project.notes ? <Row label="توضیحات" value={d.project.notes} /> : null}
      </Section>

      <Section title="۳. شرایط مالی">
        <Row label="مبلغ کل" value={<strong>{money(d.financial.amount, d.financial.currency)}</strong>} />
        <Row label="پیش‌پرداخت" value={money(d.financial.deposit, d.financial.currency)} />
        <Row label="روش پرداخت" value={d.financial.method} />
        <Row label="شرایط پرداخت" value={d.financial.terms} />
        {d.financial.extra ? <Row label="هزینه‌های جانبی" value={money(d.financial.extra, d.financial.currency)} /> : null}
        {installments.length > 0 ? (
          <div className="mt-2 overflow-hidden rounded-lg border border-[#eae3da]">
            <table className="w-full text-[10.5px]">
              <thead className="bg-[#f5f0e9] text-[#7a6d61]">
                <tr>
                  <th className="px-2 py-1.5 text-right font-medium">شرح قسط</th>
                  <th className="px-2 py-1.5 text-right font-medium">مبلغ</th>
                  <th className="px-2 py-1.5 text-right font-medium">سررسید</th>
                </tr>
              </thead>
              <tbody>
                {installments.map((row, i) => (
                  <tr key={`${row.label}-${i}`} className="border-t border-[#efe9e1]">
                    <td className="px-2 py-1.5">{row.label || `قسط ${toFa(i + 1)}`}</td>
                    <td className="px-2 py-1.5">{money(row.amount, d.financial.currency)}</td>
                    <td className="px-2 py-1.5">{row.due ? faDate(row.due) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Section>

      <Section title="۴. بندهای قرارداد">
        <ol className="space-y-2.5">
          {d.clauses.filter((c) => c.enabled).map((clause, i) => (
            <li key={clause.slug}>
              <p className="text-[11.5px] font-bold text-[#2f271f]">
                {toFa(i + 1)}. {clause.title}
              </p>
              <p className="mt-0.5 text-justify text-[11px] leading-[2.1] text-[#4a4038]">{clause.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="۵. تأیید الکترونیکی">
        <div className="grid gap-3 sm:grid-cols-2">
          {(['first', 'second'] as const).map((role) => {
            const sig = signatures.find((s) => s.role === role && s.version === contract.version)
            return (
              <div key={role} className="rounded-lg border border-[#eae3da] p-3">
                <p className="text-[10.5px] font-bold text-[#8d8074]">{role === 'first' ? 'طرف اول' : 'طرف دوم'}</p>
                <p className="mt-1 text-[11px] text-[#3a3129]">{role === 'first' ? first.name : second.name || '—'}</p>
                {sig ? (
                  <>
                    <p className="mt-1 text-[10px] text-[#1f7a52]">تأیید شده در {faDate(sig.signed_at)}</p>
                    <p className="mt-0.5 break-all font-mono text-[8.5px] text-[#8d8074]">{sig.document_hash.slice(0, 40)}…</p>
                  </>
                ) : (
                  <p className="mt-1 text-[10px] text-[#a89a8c]">در انتظار تأیید الکترونیکی</p>
                )}
              </div>
            )
          })}
        </div>
        <p className="mt-3 text-[9.5px] leading-6 text-[#8d8074]">
          این سند در سامانه پیمانو به‌صورت الکترونیکی تأیید شده است. رکورد تأیید شامل شناسه کاربر، زمان سرور و اثر انگشت
          SHA-256 نسخه است. ارزش اثباتی این روش به حوزه قضایی مربوطه بستگی دارد و باید پیش از استناد بررسی حقوقی شود.
        </p>
      </Section>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#eae3da] pt-3 text-[9px] text-[#a89a8c]">
        <span>
          وضعیت: {CONTRACT_STATUS_LABEL[contract.status]} · تعداد بند: {faNum(d.clauses.filter((c) => c.enabled).length)} ·
          مبلغ: {money(d.financial.amount, d.financial.currency)}
        </span>
        <span className="font-mono">{contract.document_hash ? `${contract.document_hash.slice(0, 24)}…` : 'بدون اثر انگشت تا تأیید نهایی'}</span>
      </footer>

      {compact ? null : (
        <div className="mt-3 text-center text-[9px] text-[#b7aa9c]">
          صادرشده توسط پیمانو · peymano · تمام صفحات این سند بخشی از یک قرارداد واحد هستند
        </div>
      )}
    </article>
  )
}
