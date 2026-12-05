import React from 'react';
import { FinancialTerms, LegalRights } from '@/types';
import { Coins, CheckCircle, ShieldAlert, Award } from 'lucide-react';
import { formatPriceTomans, toPersianDigits } from '@/utils/formatters';

interface Step4Props {
  financial: FinancialTerms;
  rights: LegalRights;
  onFinancialChange: (financial: FinancialTerms) => void;
  onRightsChange: (rights: LegalRights) => void;
}

export const Step4Financial: React.FC<Step4Props> = ({
  financial,
  rights,
  onFinancialChange,
  onRightsChange,
}) => {
  const scheduleOptions: { id: FinancialTerms['schedule_type']; label: string; desc: string; percent: number }[] = [
    {
      id: '50_50',
      label: '۵۰٪ پیش‌پرداخت — ۵۰٪ هنگام تحویل',
      desc: 'روش مرسوم بازار؛ ۵۰٪ دستمزد هنگام امضای قرارداد و ۵۰٪ باقیمانده همزمان با تحویل فایل‌های اصلی.',
      percent: 50,
    },
    {
      id: '30_30_40',
      label: '۳۰٪ شروع — ۳۰٪ تایید طرح اولیه — ۴۰٪ تحویل',
      desc: 'روش ۳ مرحله‌ای ویژه پروژه‌های بزرگتر یا هویت سازمانی.',
      percent: 30,
    },
    {
      id: '100_upfront',
      label: 'پرداخت کامل پیش از شروع کار (۱۰۰٪)',
      desc: 'تمامی مبلغ قرارداد قبل از آغاز فرآیند دیزاین تسویه می‌شود.',
      percent: 100,
    },
    {
      id: '100_delivery',
      label: 'پرداخت کامل هنگام تحویل پروژه (۱۰۰٪)',
      desc: 'تسویه یکجای مبلغ پس از تایید خروجی‌های نهایی.',
      percent: 0,
    },
  ];

  return (
    <div className="space-y-8 max-w-4xl mx-auto text-right">
      <div className="text-center max-w-xl mx-auto space-y-1">
        <h2 className="text-2xl font-heading font-black text-[#F7F4F1]">
          شرایط مالی، پرداخت و حقوق قانونی
        </h2>
        <p className="text-xs text-[#AAA19A]">
          مبلغ قرارداد، اقساط، نحوه واگذاری مالکیت اثر و روش حل اختلاف را تعیین نمایید.
        </p>
      </div>

      {/* Financial Section */}
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <div className="p-2 rounded-xl bg-[#FF784D]/10 text-[#FF784D]">
            <Coins className="w-4 h-4" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
            موضوع و مبلغ قرارداد
          </h3>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
            مبلغ کل قرارداد (به تومان) <span className="text-[#FF784D]">*</span>
          </label>
          <div className="relative">
            <input
              type="text"
              value={financial.total_amount ? financial.total_amount.toString() : ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/\D/g, '');
                const num = parseInt(raw, 10) || 0;
                onFinancialChange({ ...financial, total_amount: num });
              }}
              placeholder="مثال: 20000000"
              className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-4 py-3 text-base text-[#F7F4F1] font-mono font-bold focus:outline-none focus:border-[#FF784D]"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-[#FF784D] font-medium">
              <span>معادل به حروف و عدد:</span>
              <span className="font-bold">{formatPriceTomans(financial.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Schedule Selector */}
        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-2.5">
            شیوه پرداخت دستمزد:
          </label>
          <div className="space-y-2.5">
            {scheduleOptions.map((opt) => {
              const isSelected = financial.schedule_type === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() =>
                    onFinancialChange({
                      ...financial,
                      schedule_type: opt.id,
                      schedule_description: opt.desc,
                      initial_payment_percent: opt.percent,
                    })
                  }
                  className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-[#201C19] border-[#FF784D] ring-1 ring-[#FF784D]/30'
                      : 'bg-[#100F0E] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded-full border mt-0.5 flex items-center justify-center shrink-0 ${
                      isSelected ? 'border-[#FF784D] bg-[#FF784D]' : 'border-white/20'
                    }`}
                  >
                    {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-[#100F0E]" />}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-[#F7F4F1]">{opt.label}</h4>
                    <p className="text-[11px] text-[#AAA19A] mt-0.5 leading-relaxed">{opt.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Rights & Dispute Resolution */}
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 pb-3 border-b border-white/10">
          <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
            <Award className="w-4 h-4" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
            حقوق مالکیت معنوی، نمونه‌کار و حل اختلاف
          </h3>
        </div>

        {/* IP Transfer */}
        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-2">
            وضعیت انتقال حقوق مادی اثر:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'full_after_settlement', label: 'انتقال کامل پس از تسویه حساب' },
              { id: 'limited', label: 'انتقال محدود به موضوع کارفرما' },
              { id: 'without_transfer', label: 'بدون انتقال (تنها حق استفاده)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onRightsChange({ ...rights, ip_transfer_type: item.id as any })}
                className={`p-3 rounded-xl border text-xs font-medium text-right transition-all cursor-pointer ${
                  rights.ip_transfer_type === item.id
                    ? 'bg-[#FF784D]/15 border-[#FF784D] text-[#FF784D] font-bold'
                    : 'bg-[#100F0E] border-white/10 text-[#AAA19A] hover:border-white/20'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Portfolio Permission */}
        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-2">
            اجازه استفاده و نمایش در نمونه‌کار طراح:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'allowed', label: 'طراح مجاز است آزادانه نمایش دهد' },
              { id: 'after_publish', label: 'فقط پس از انتشار رسمی کارفرما' },
              { id: 'not_allowed', label: 'عدم نمایش (کاملاً محرمانه)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onRightsChange({ ...rights, portfolio_permission: item.id as any })}
                className={`p-3 rounded-xl border text-xs font-medium text-right transition-all cursor-pointer ${
                  rights.portfolio_permission === item.id
                    ? 'bg-[#FF784D]/15 border-[#FF784D] text-[#FF784D] font-bold'
                    : 'bg-[#100F0E] border-white/10 text-[#AAA19A] hover:border-white/20'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dispute Resolution */}
        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-2">
            روش حل اختلاف و داوری مرضی‌الطرفین:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'arbitration_guild', label: 'داوری انجمن صنفی طراحان گرافیک ایران' },
              { id: 'arbitration_council', label: 'مذاکره، سپس شورای حل اختلاف' },
              { id: 'direct_court', label: 'مراجعه مستقیم به مراجع قضایی' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onRightsChange({ ...rights, dispute_resolution: item.id as any })}
                className={`p-3 rounded-xl border text-xs font-medium text-right transition-all cursor-pointer ${
                  rights.dispute_resolution === item.id
                    ? 'bg-[#FF784D]/15 border-[#FF784D] text-[#FF784D] font-bold'
                    : 'bg-[#100F0E] border-white/10 text-[#AAA19A] hover:border-white/20'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
