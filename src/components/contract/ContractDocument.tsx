import { LogoMark } from '@/components/brand/Brand';
import { buildSections, type DocMeta } from '@/lib/document';
import type { ContractPayload } from '@/lib/types';
import { faDateTime, faNum } from '@/lib/utils';

export function ContractDocument({
  payload,
  meta,
  compact,
  signatureNames = {},
}: {
  payload: ContractPayload;
  meta: DocMeta;
  compact?: boolean;
  signatureNames?: Record<string, string>;
}) {
  const sections = buildSections(payload);
  const parties = payload.parties ?? {};

  return (
    <article className={compact ? 'paper rounded-2xl p-5 text-[12px]' : 'paper mx-auto w-full max-w-[820px] rounded-xl p-7 shadow-2xl md:p-12'}>
      {/* Letterhead */}
      <header className="mb-6 flex items-start justify-between gap-4 border-b pb-5 doc-line">
        <div className="flex items-center gap-2.5">
          <span className="rounded-lg bg-[#100F0E] p-1.5">
            <LogoMark size={22} tone="accent" />
          </span>
          <div>
            <p className="font-display text-[15px] font-black leading-none text-[#17130f]">پیمانو</p>
            <p className="mt-1 font-sans text-[7px] tracking-[0.3em] text-[#8A8079]">PEYMANO</p>
          </div>
        </div>
        <div className="text-left">
          <p className="font-sans text-[9px] text-[#8A8079]">شماره سند</p>
          <p className="font-sans text-[11px] font-medium text-[#3A322C] num" dir="ltr">{meta.reference}</p>
        </div>
      </header>

      <h1 className={`text-center font-display font-black leading-tight text-[#17130f] ${compact ? 'text-lg' : 'text-[26px]'}`}>
        {meta.title}
      </h1>
      <p className="mt-2 text-center font-sans text-[10px] text-[#8A8079]">
        نسخه {faNum(meta.version)} · تاریخ ایجاد {meta.createdAt ? faDateTime(meta.createdAt) : '—'}
        {meta.statusLabel ? ` · وضعیت: ${meta.statusLabel}` : ''}
      </p>

      <div className="my-6 h-px doc-line bg-current opacity-20" />

      {/* Parties summary */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {(['first', 'second'] as const).map((key) => {
          const party = parties[key];
          return (
            <div key={key} className="rounded-lg border border-black/10 bg-black/[0.02] p-3">
              <p className="font-sans text-[9px] text-[#8A8079]">{key === 'first' ? 'طرف اول' : 'طرف دوم'}</p>
              <p className="mt-1 font-display text-[13px] font-bold text-[#17130f]">{party?.full_name || '—'}</p>
              <p className="font-sans text-[10px] text-[#5B534C]">{party?.role_title || '—'}</p>
              {party?.email && (
                <p className="mt-0.5 font-sans text-[9px] text-[#8A8079]" dir="ltr">
                  {party.email}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Sections */}
      <div className="space-y-5">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className={`font-display font-bold text-[#17130f] ${compact ? 'text-[13px]' : 'text-[15px]'}`}>{section.title}</h2>
            <div className="mt-2 space-y-1.5">
              {section.rows.map((row, i) => (
                <div key={i} className="flex gap-2">
                  {row.label && (
                    <span className="min-w-[104px] shrink-0 font-sans text-[11px] font-medium text-[#3A322C]">{row.label}:</span>
                  )}
                  <span className="font-sans text-[11px] leading-[1.9] text-[#3A332C]">{row.value}</span>
                </div>
              ))}
              {section.paragraphs?.map((p, i) => (
                <p key={i} className="font-sans text-[11px] leading-[1.95] text-[#3A332C]">
                  {p}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Signatures */}
      <div className="mt-8 border-t pt-5 doc-line">
        <h2 className="font-display text-[14px] font-bold text-[#17130f]">تأییدهای الکترونیکی</h2>
        <p className="mt-1 font-sans text-[9px] leading-5 text-[#8A8079]">
          هر طرف به‌صورت مستقل همین نسخه را تأیید کرده است. زمان تأیید توسط سرور ثبت می‌شود.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(['first_party', 'second_party'] as const).map((role) => {
            const sig = meta.signatures?.find((s) => s.party_role === role);
            return (
              <div key={role} className="rounded-lg border border-black/10 p-3">
                <p className="font-sans text-[9px] text-[#8A8079]">{role === 'first_party' ? 'طرف اول' : 'طرف دوم'}</p>
                <p className="mt-1 font-display text-[12px] font-bold text-[#17130f]">
                  {role === 'first_party' ? parties.first?.full_name || '—' : parties.second?.full_name || '—'}
                </p>
                {sig ? (
                  <>
                    <p className="mt-1 font-sans text-[10px] text-[#2F7A57]">✓ تأیید شده — {faDateTime(sig.signed_at)}</p>
                    <p className="mt-1 break-all font-mono text-[8px] text-[#8A8079]" dir="ltr">
                      {sig.document_hash.slice(0, 32)}…
                    </p>
                    <p className="font-sans text-[8px] text-[#8A8079]">تأییدکننده: {signatureNames[sig.signer_id] ?? '—'}</p>
                    {sig.declaration_text && (
                      <p className="mt-1.5 border-t border-black/10 pt-1.5 font-sans text-[8px] leading-4 text-[#5C534C]">
                        {sig.declaration_text}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="mt-1 font-sans text-[10px] text-[#A89C92]">در انتظار تأیید الکترونیکی</p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <footer className="mt-7 border-t pt-4 doc-line">
        {meta.hash && (
          <p className="break-all font-mono text-[8px] leading-4 text-[#A89C92]" dir="ltr">
            SHA-256: {meta.hash}
          </p>
        )}
        <p className="mt-2 font-sans text-[8.5px] leading-5 text-[#A89C92]">
          این سند توسط پلتفرم پیمانو تولید شده است. تأیید الکترونیکی در پیمانو امضای دیجیتال دارای گواهی رسمی
          محسوب نمی‌شود؛ اعتبار حقوقی آن باید در حوزه قضایی مربوط بررسی شود. مدارک هویتی و ویدیوهای احراز هویت
          بخشی از این سند نیستند.
        </p>
      </footer>
    </article>
  );
}
