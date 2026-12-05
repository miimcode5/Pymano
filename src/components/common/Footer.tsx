import React from 'react';
import { LogoFull } from '@/brand/LogoFull';
import { ShieldCheck, Mail, Phone, MapPin, ExternalLink, Heart } from 'lucide-react';
import { toPersianDigits } from '@/utils/formatters';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-[#100F0E] border-t border-white/[0.08] mt-20 pt-16 pb-12 text-right">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand & About */}
          <div className="space-y-4">
            <LogoFull size="md" showSubtitle={true} />
            <p className="text-xs text-[#AAA19A] leading-relaxed mt-3">
              پیمانو، سامانه یکپارچه و مدرن تنظیم، اعتبارسنجی هویتی و امضای الکترونیک قراردادهای کاری طراحان، فریلنسرها و شرکت‌ها بر اساس چارچوب‌های استاندارد حقوقی و صنفی.
            </p>
            <div className="flex items-center gap-2 pt-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#35B982]/10 border border-[#35B982]/25 text-[#35B982] text-xs font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                احراز هویت دوطرفه و تایید تغییرناپذیر
              </span>
            </div>
          </div>

          {/* Contract Categories */}
          <div className="space-y-3">
            <h4 className="text-sm font-heading font-bold text-[#F7F4F1]">قراردادهای پرکاربرد</h4>
            <ul className="space-y-2 text-xs text-[#AAA19A]">
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">قرارداد طراحی لوگو و نشان تجاری</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">قرارداد طراحی هویت بصری جامع</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">قرارداد طراحی فونت و تایپ‌فیس اختصاصی</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">قرارداد طراحی بسته‌بندی و لیبل صنعتی</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">قرارداد طراحی رابط کاربری وب و اپلیکیشن</li>
            </ul>
          </div>

          {/* Quick Links & Legal */}
          <div className="space-y-3">
            <h4 className="text-sm font-heading font-bold text-[#F7F4F1]">راهنما و قوانین</h4>
            <ul className="space-y-2 text-xs text-[#AAA19A]">
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">مراحل اعتبارسنجی ویدئویی و کارت ملی</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">نحوه دعوت از طرف دوم و امضای دیجیتال</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">حفظ محرمانگی و حریم خصوصی اسناد</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">استعلام اصالت هش SHA-256 قراردادها</li>
              <li className="hover:text-[#FF784D] transition-colors cursor-pointer">شرایط و قوانین عمومی پلتفرم پیمانو</li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h4 className="text-sm font-heading font-bold text-[#F7F4F1]">پشتیبانی و ارتباط</h4>
            <div className="space-y-2 text-xs text-[#AAA19A]">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#FF784D] shrink-0" />
                <span>{toPersianDigits('021-88992233')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#FF784D] shrink-0" />
                <span className="font-mono">support@peymano.ir</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#FF784D] shrink-0 mt-0.5" />
                <span className="leading-relaxed">تهران، میدان ونک، برج فناوری پیمانو، واحد ۱۴</span>
              </div>
            </div>
          </div>
        </div>

        {/* Legal Disclaimer Box */}
        <div className="mt-12 p-4 rounded-2xl bg-[#171513] border border-white/[0.08] text-xs text-[#AAA19A] leading-relaxed flex items-start gap-3">
          <div className="p-2 rounded-xl bg-[#F2B84B]/10 text-[#F2B84B] shrink-0 mt-0.5">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold text-[#F7F4F1] block mb-1">سلب مسئولیت قانونی:</span>
            کلیه قالب‌های قراردادی این سامانه با الهام از استانداردهای انجمن‌های صنفی و رویه‌های معتبر حقوقی تدوین شده است. کاربران محترم قبل از امضای نهایی می‌توانند مفاد را ویرایش و سفارشی‌سازی نمایند. در صورت بروز ابهامات پیچیده، مشورت با وکیل دادگستری توصیه می‌شود.
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-8 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#77706A]">
          <p>© {toPersianDigits('1405')} سامانه پیمانو (PEYMANO) — تمامی حقوق محفوظ است.</p>
          <div className="flex items-center gap-1">
            <span>طراحی و توسعه با بالاترین استانداردهای امنیتی و فرانت‌اند</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
