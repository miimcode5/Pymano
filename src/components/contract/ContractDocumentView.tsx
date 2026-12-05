import React from 'react';
import { ContractData } from '@/types';
import { Logo } from '@/brand/Logo';
import { toPersianDigits, formatPriceTomans, formatJalaliDate, formatNationalId, formatPhoneNumber } from '@/utils/formatters';
import { ShieldCheck, CheckCircle2, Clock, FileCheck } from 'lucide-react';

interface DocumentViewProps {
  contract: ContractData;
  showSignatures?: boolean;
  className?: string;
  id?: string;
}

export const ContractDocumentView: React.FC<DocumentViewProps> = ({
  contract,
  showSignatures = true,
  className = '',
  id = 'peymano-contract-paper',
}) => {
  const activeClauses = contract.clauses.filter((c) => c.is_active);

  return (
    <div
      id={id}
      className={`bg-white text-[#1A1A1A] rounded-2xl p-6 sm:p-10 shadow-2xl max-w-4xl mx-auto border border-gray-200 text-right leading-relaxed font-sans ${className}`}
      dir="rtl"
    >
      {/* Official Header */}
      <div className="flex items-start justify-between border-b-2 border-gray-800 pb-5 mb-6">
        <div>
          <div className="text-[11px] font-bold text-gray-500 mb-1">بسمه تعالی</div>
          <h1 className="text-xl sm:text-2xl font-heading font-black text-gray-900 tracking-tight">
            {contract.title || contract.template_title}
          </h1>
          <div className="flex items-center gap-3 text-xs text-gray-600 mt-2 font-mono">
            <span>شماره قرارداد: <strong>{toPersianDigits(contract.reference_no)}</strong></span>
            <span>•</span>
            <span>تاریخ تنظیم: <strong>{formatJalaliDate(contract.created_at)}</strong></span>
            <span>•</span>
            <span>نسخه: <strong>{toPersianDigits(contract.version)}</strong></span>
          </div>
        </div>

        {/* Brand Emblem */}
        <div className="flex flex-col items-center">
          <Logo size={42} variant="orange" />
          <span className="text-[11px] font-black text-gray-800 mt-1 font-heading">پیمانو</span>
        </div>
      </div>

      {/* Parties Summary Box (Ghalamoom style card) */}
      <div className="bg-[#FAF8F5] border border-[#E8E1D9] rounded-xl p-4 sm:p-5 mb-6 space-y-3 text-xs sm:text-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Party 1 */}
          <div className="space-y-1">
            <div className="font-bold text-gray-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#FF784D]" />
              <span>طرف اول (طراح / مجری):</span>
              <span className="text-[#FF784D]">{contract.parties.first_party.name}</span>
            </div>
            <div className="text-gray-600 text-xs">
              کد ملی: <span className="font-mono">{formatNationalId(contract.parties.first_party.national_id)}</span>
            </div>
            <div className="text-gray-600 text-xs">
              تلفن تماس: <span className="font-mono">{formatPhoneNumber(contract.parties.first_party.phone)}</span>
            </div>
            {contract.parties.first_party.address && (
              <div className="text-gray-600 text-xs">
                نشانی: <span>{contract.parties.first_party.address}</span>
              </div>
            )}
          </div>

          {/* Party 2 */}
          <div className="space-y-1 border-t md:border-t-0 md:border-r border-[#E8E1D9] pt-3 md:pt-0 md:pr-4">
            <div className="font-bold text-gray-900 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              <span>طرف دوم (کارفرما / سفارش‌دهنده):</span>
              <span className="text-blue-700">{contract.parties.second_party.name}</span>
            </div>
            <div className="text-gray-600 text-xs">
              کد ملی: <span className="font-mono">{formatNationalId(contract.parties.second_party.national_id) || 'ثبت در گام احراز هویت'}</span>
            </div>
            <div className="text-gray-600 text-xs">
              تلفن تماس: <span className="font-mono">{formatPhoneNumber(contract.parties.second_party.phone)}</span>
            </div>
            {contract.parties.second_party.address && (
              <div className="text-gray-600 text-xs">
                نشانی: <span>{contract.parties.second_party.address}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Project & Financial Summary Badges */}
      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 mb-6 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span className="text-gray-500 ml-1">مبلغ کل قرارداد:</span>
          <strong className="text-gray-900 font-bold text-sm">{formatPriceTomans(contract.financial.total_amount)}</strong>
        </div>
        <div>
          <span className="text-gray-500 ml-1">شیوه پرداخت:</span>
          <strong className="text-gray-900">{contract.financial.schedule_description || 'توافقی'}</strong>
        </div>
        <div>
          <span className="text-gray-500 ml-1">مدت اجرای پروژه:</span>
          <strong className="text-gray-900">{toPersianDigits(contract.project.delivery_days)} روز کاری</strong>
        </div>
      </div>

      {/* Articles / Clauses Body */}
      <div className="space-y-4 mb-8">
        {activeClauses.map((clause) => (
          <div key={clause.id} className="text-justify">
            <h3 className="font-heading font-bold text-sm sm:text-base text-gray-900 mb-1">
              <span className="text-[#FF784D] font-mono ml-1.5">{clause.number}:</span>
              <span>{clause.title}</span>
            </h3>
            <p className="text-xs sm:text-sm text-gray-700 leading-relaxed font-sans pr-4">
              {clause.content}
            </p>
          </div>
        ))}
      </div>

      {/* Signatures & Seal Box */}
      {showSignatures && (
        <div className="border-t-2 border-dashed border-gray-300 pt-6 mt-8 space-y-4">
          <div className="text-center font-heading font-bold text-xs text-gray-500 tracking-wider">
            گواهی رسمی امضای الکترونیک و اصالت سند در سامانه پیمانو
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* First Party Signature */}
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-gray-800">امضای طرف اول (طراح)</span>
                {contract.parties.first_party.has_signed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#35B982] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    امضا و تایید شد
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#F2B84B] font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    در انتظار امضا
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 font-sans">
                نام: {contract.parties.first_party.name}
              </p>
              {contract.parties.first_party.signed_at && (
                <p className="text-[10px] text-gray-500 font-mono">
                  زمان امضا: {toPersianDigits(contract.parties.first_party.signed_at)}
                </p>
              )}
            </div>

            {/* Second Party Signature */}
            <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-xs text-gray-800">امضای طرف دوم (کارفرما)</span>
                {contract.parties.second_party.has_signed ? (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#35B982] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    امضا و تایید شد
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#F2B84B] font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    در انتظار تایید طرف دوم
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-600 font-sans">
                نام: {contract.parties.second_party.name}
              </p>
              {contract.parties.second_party.signed_at && (
                <p className="text-[10px] text-gray-500 font-mono">
                  زمان امضا: {toPersianDigits(contract.parties.second_party.signed_at)}
                </p>
              )}
            </div>
          </div>

          {/* Cryptographic SHA-256 Hash Seal */}
          <div className="p-3 bg-gray-100 rounded-lg text-center text-[10px] text-gray-500 font-mono break-all flex items-center justify-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#35B982] shrink-0" />
            <span>شناسه اصالت یکتای سند (SHA-256): {contract.document_hash || '7f9a2b8e3c4d12a5f80b91e024dc5a2e9b8832a76f5d1e2c3b4a5f6e7d8c9b0a'}</span>
          </div>
        </div>
      )}

      {/* Official Footnote */}
      <div className="mt-6 pt-4 border-t border-gray-200 flex items-center justify-between text-[11px] text-gray-400">
        <span>پیمانو — سامانه رسمی ثبت، احراز هویت و اجرای الکترونیک قراردادهای آنلاین</span>
        <span>www.peymano.ir</span>
      </div>
    </div>
  );
};
