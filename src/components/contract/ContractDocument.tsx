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
    <article
      className={
        compact
          ? 'paper rounded-2xl p-5 text-[12px]'
          : 'paper mx-auto w-full max-w-[820px] rounded-xl p-7 shadow-2xl md:p-12'
      }
    >
      {/* Brand rule — the first thing you see on the printed page */}
      <div className="doc-topline" aria-hidden />

      {/* Letterhead */}
      <header className="doc-letterhead">
        <div className="flex items-center gap-3">
          <span className="doc-logo">
            <LogoMark size={24} tone="accent" />
          </span>
          <div>
            <p className="font-display text-[17px] font-black leading-none text-[#17130f]">پیمانو</p>
            <p className="mt-1.5 font-sans text-[7px] tracking-[0.34em] text-[#A89C92]">PEYMANO · CONTRACTS</p>
          </div>
        </div>

        <div className="doc-meta">
          <div>
            <p className="doc-meta-label">شماره سند</p>
            <p className="doc-meta-value num" dir="ltr">
              {meta.reference}
            </p>
          </div>
          <div className="doc-meta-divider" aria-hidden />
          <div>
            <p className="doc-meta-label">نسخه</p>
            <p className="doc-meta-value">{faNum(meta.version)}</p>
          </div>
          {meta.statusLabel && (
            <>
              <div className="doc-meta-divider" aria-hidden />
              <div>
                <p className="doc-meta-label">وضعیت</p>
                <p className="doc-meta-value">{meta.statusLabel}</p>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Title block */}
      <div className="doc-title">
        <p className="doc-eyebrow">سند قرارداد</p>
        <h1 className={`font-display font-black leading-tight text-[#17130f] ${compact ? 'text-lg' : 'text-[26px]'}`}>
          {meta.title}
        </h1>
        <p className="mt-2 font-sans text-[9.5px] text-[#8A8079]">
          {meta.createdAt ? `تاریخ ایجاد ${faDateTime(meta.createdAt)}` : 'تاریخ ایجاد —'}
        </p>
        <span className="doc-rule" aria-hidden />
      </div>

      {/* Parties */}
      <div className={`grid gap-3 sm:grid-cols-2 ${compact ? 'mt-5' : 'mt-7'}`}>
        {(['first', 'second'] as const).map((key) => {
          const party = parties[key];
          return (
            <div key={key} className="doc-party">
              <p className="font-sans text-[8px] tracking-[0.12em] text-[#A89C92]">
                {key === 'first' ? 'طرف اول' : 'طرف دوم'}
              </p>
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
      <div className={`space-y-5 ${compact ? 'mt-5' : 'mt-7'}`}>
        {sections.map((section, index) => (
          <section key={section.title} className="doc-section">
            <div className="doc-section-head">
              <span className="doc-chip">{faNum(index + 1)}</span>
              <h2 className={`font-display font-bold text-[#17130f] ${compact ? 'text-[13px]' : 'text-[15px]'}`}>
                {section.title}
              </h2>
            </div>
            <div className="mt-2 space-y-1.5">
              {section.rows.map((row, i) => (
                <div key={i} className="flex gap-2">
                  {row.label && (
                    <span className="min-w-[104px] shrink-0 font-sans text-[11px] font-medium text-[#3A322C]">
                      {row.label}:
                    </span>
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
      <div className={`doc-signatures ${compact ? 'mt-6' : 'mt-8'}`}>
        <div className="doc-section-head">
          <span className="doc-chip">✓</span>
          <h2 className="font-display text-[14px] font-bold text-[#17130f]">تأییدهای الکترونیکی</h2>
        </div>
        <p className="mt-1 font-sans text-[9px] leading-5 text-[#8A8079]">
          هر طرف به‌صورت مستقل همین نسخه را تأیید کرده است. زمان تأیید توسط سرور ثبت می‌شود.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(['first_party', 'second_party'] as const).map((role) => {
            const sig = meta.signatures?.find((s) => s.party_role === role);
            return (
              <div key={role} className={`doc-party ${sig ? 'doc-party--signed' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-sans text-[8px] tracking-[0.12em] text-[#A89C92]">
                    {role === 'first_party' ? 'طرف اول' : 'طرف دوم'}
                  </p>
                  {sig && <span className="doc-stamp">تأیید شد</span>}
                </div>
                <p className="mt-1 font-display text-[12px] font-bold text-[#17130f]">
                  {role === 'first_party' ? parties.first?.full_name || '—' : parties.second?.full_name || '—'}
                </p>
                {sig ? (
                  <>
                    <p className="mt-1 font-sans text-[9.5px] text-[#2F7A57]">{faDateTime(sig.signed_at)}</p>
                    <p className="mt-1 break-all font-mono text-[7.5px] text-[#8A8079]" dir="ltr">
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

      {/* Footer (in-flow) */}
      <footer className="doc-footer doc-line">
        <div className="flex items-center justify-between gap-3">
          <span className="font-sans text-[8px] tracking-[0.14em] text-[#A89C92]">پیمانو · سند قرارداد</span>
          <span className="font-sans text-[8px] text-[#A89C92] num" dir="ltr">
            {meta.reference} · v{meta.version}
          </span>
        </div>
        {meta.hash && (
          <p className="mt-1.5 break-all font-mono text-[7.5px] leading-4 text-[#B4A9A0]" dir="ltr">
            SHA-256 {meta.hash}
          </p>
        )}
      </footer>

      {/* Repeats on every printed page */}
      <div className="doc-print-band" aria-hidden>
        <span>پیمانو — سند قرارداد</span>
        <span dir="ltr">{meta.reference} · v{meta.version}</span>
      </div>
    </article>
  );
}
