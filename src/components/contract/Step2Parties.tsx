import React from 'react';
import { ContractParties } from '@/types';
import { User, Phone, CreditCard, MapPin, Award, ShieldCheck } from 'lucide-react';

interface Step2Props {
  parties: ContractParties;
  onChange: (parties: ContractParties) => void;
}

export const Step2Parties: React.FC<Step2Props> = ({ parties, onChange }) => {
  const updateFirstParty = (field: string, val: string) => {
    onChange({
      ...parties,
      first_party: {
        ...parties.first_party,
        [field]: val,
      },
    });
  };

  const updateSecondParty = (field: string, val: string) => {
    onChange({
      ...parties,
      second_party: {
        ...parties.second_party,
        [field]: val,
      },
    });
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto text-right">
      <div className="text-center max-w-xl mx-auto space-y-1">
        <h2 className="text-2xl font-heading font-black text-[#F7F4F1]">
          مشخصات طرفین قرارداد
        </h2>
        <p className="text-xs text-[#AAA19A]">
          اطلاعات هویتی و ارتباطی کارفرما و مجری با حفظ محرمانگی در این بخش درج می‌گردد.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* First Party (Creator/Designer) */}
        <div className="bg-[#171513] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-[#FF784D]/10 text-[#FF784D]">
                <User className="w-4 h-4" />
              </div>
              <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
                طرف اول (تنظیم‌کننده / طراح)
              </h3>
            </div>
            {parties.first_party.is_verified && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#35B982] bg-[#35B982]/10 px-2 py-0.5 rounded-full border border-[#35B982]/20">
                <ShieldCheck className="w-3 h-3" />
                هویت تایید شده
              </span>
            )}
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                نام و نام خانوادگی / نام شرکت <span className="text-[#FF784D]">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={parties.first_party.name}
                  onChange={(e) => updateFirstParty('name', e.target.value)}
                  placeholder="مثال: سروش کاویانی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                شماره ملی / شناسه ملی <span className="text-[#FF784D]">*</span>
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={11}
                  value={parties.first_party.national_id}
                  onChange={(e) => updateFirstParty('national_id', e.target.value)}
                  placeholder="۱۰ رقم کد ملی یا ۱۱ رقم شناسه ملی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                شماره تلفن همراه <span className="text-[#FF784D]">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={11}
                  value={parties.first_party.phone}
                  onChange={(e) => updateFirstParty('phone', e.target.value)}
                  placeholder="مثال: 09121234567"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                نشانی اقامتگاه قانونی / دفتر کار
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#77706A] absolute right-3.5 top-3" />
                <textarea
                  rows={2}
                  value={parties.first_party.address || ''}
                  onChange={(e) => updateFirstParty('address', e.target.value)}
                  placeholder="استان، شهر، خیابان، پلاک، طبقه و واحد"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D] resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Second Party (Client / Employer) */}
        <div className="bg-[#171513] border border-white/10 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                <User className="w-4 h-4" />
              </div>
              <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
                طرف دوم (سفارش‌دهنده / کارفرما)
              </h3>
            </div>
            <span className="text-[11px] text-[#AAA19A] bg-white/5 px-2 py-0.5 rounded-full border border-white/10">
              دعوت با لینک اختصاصی
            </span>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                نام و نام خانوادگی / نام شرکت طرف دوم <span className="text-[#FF784D]">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={parties.second_party.name}
                  onChange={(e) => updateSecondParty('name', e.target.value)}
                  placeholder="مثال: مهندس امیررضا ابراهیمی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                شماره ملی / شناسه ثبت شرکت
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={11}
                  value={parties.second_party.national_id}
                  onChange={(e) => updateSecondParty('national_id', e.target.value)}
                  placeholder="کد ملی ۱۰ رقمی کارفرما"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                تلفن همراه کارفرما (جهت ارسال پیامک دعوت) <span className="text-[#FF784D]">*</span>
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={11}
                  value={parties.second_party.phone}
                  onChange={(e) => updateSecondParty('phone', e.target.value)}
                  placeholder="مثال: 09129876543"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                نشانی محل سکونت یا دفتر کارفرما
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#77706A] absolute right-3.5 top-3" />
                <textarea
                  rows={2}
                  value={parties.second_party.address || ''}
                  onChange={(e) => updateSecondParty('address', e.target.value)}
                  placeholder="اختیاری — نشانی طرف دوم"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D] resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
