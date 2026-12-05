import React from 'react';
import { LogoFull } from '@/brand/LogoFull';
import { Button } from '@/components/common/Button';
import { ContractTemplate } from '@/types';
import { 
  FileText, 
  ShieldCheck, 
  ArrowLeft, 
  CheckCircle2, 
  Sparkles, 
  Lock, 
  Smartphone, 
  Download,
  Award,
  Users
} from 'lucide-react';
import { toPersianDigits } from '@/utils/formatters';

interface HomePageProps {
  templates: ContractTemplate[];
  onStartContract: (templateSlug?: string) => void;
  onExploreContracts: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  templates,
  onStartContract,
  onExploreContracts,
}) => {
  return (
    <div className="space-y-20 text-right">
      {/* Hero Section (Ghalamoom inspired dark premium aesthetic) */}
      <section className="relative pt-10 pb-16 overflow-hidden">
        {/* Ambient Glows */}
        <div className="absolute top-1/2 right-1/2 translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-[#FF784D]/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-10 left-10 w-[300px] h-[300px] bg-blue-500/5 rounded-full blur-[100px] pointer-events-none" />

        <div className="max-w-4xl mx-auto px-4 text-center space-y-6 relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#201C19] border border-white/10 text-xs text-[#AAA19A] shadow-sm">
            <span className="p-1 rounded-full bg-[#FF784D] text-[#100F0E]">
              <Sparkles className="w-3 h-3 stroke-[3]" />
            </span>
            <span>سامانه رسمی تنظیم و امضای الکترونیک قراردادهای کاری</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-heading font-black text-[#F7F4F1] leading-tight sm:leading-tight">
            سازنده حرفه‌ای <span className="text-[#FF784D]">قراردادهای طراحی</span> و فریلنسری
          </h1>

          <p className="text-sm sm:text-base text-[#AAA19A] max-w-2xl mx-auto leading-relaxed">
            نوع قرارداد را انتخاب کن، اطلاعات طرفین و پروژه را با چند تیک پر کن، پیش‌نویس حقوقی استاندارد را ویرایش نما، و با احراز هویت ویدئویی دوطرفه، خروجی رسمی PDF و Word همراه با کد اصالت تغییرناپذیر دریافت کن.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-4">
            <Button
              size="lg"
              variant="primary"
              onClick={() => onStartContract()}
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="end"
              className="w-full sm:w-auto shadow-glowLg px-8"
            >
              شروع رایگان ساخت قرارداد
            </Button>

            <Button
              size="lg"
              variant="secondary"
              onClick={onExploreContracts}
              icon={<FileText className="w-4 h-4" />}
              className="w-full sm:w-auto"
            >
              مشاهده قراردادهای من
            </Button>
          </div>

          {/* Quick Trust Badges */}
          <div className="pt-8 flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-xs text-[#AAA19A]">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#35B982]" />
              <span>مبتنی بر استانداردهای انجمن صنفی طراحان</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#35B982]" />
              <span>احراز هویت دوطرفه با ویدیوی سلفی</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-[#35B982]" />
              <span>امضای الکترونیک با هش امن SHA-256</span>
            </div>
          </div>
        </div>
      </section>

      {/* Contract Templates Showcase */}
      <section className="max-w-6xl mx-auto px-4 space-y-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF784D]" />
              <h2 className="text-xl sm:text-2xl font-heading font-black text-[#F7F4F1]">
                قالب‌های آماده قرارداد بر اساس دسته‌بندی
              </h2>
            </div>
            <p className="text-xs text-[#AAA19A] mt-1">
              قالب متناسب با تخصص خود را انتخاب نموده و در کمتر از ۲ دقیقه قرارداد رسمی منعقد کنید.
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => onStartContract()}
          >
            مشاهده همه قالب‌ها ({toPersianDigits(templates.length)})
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.slice(0, 6).map((tpl) => (
            <div
              key={tpl.id}
              onClick={() => onStartContract(tpl.slug)}
              className="bg-[#171513] hover:bg-[#201C19] border border-white/10 hover:border-[#FF784D]/40 rounded-2xl p-5 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-glow group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-[#AAA19A] border border-white/10">
                    {tpl.category}
                  </span>
                  <span className="text-xs text-[#FF784D] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 font-bold">
                    تنظیم قرارداد
                    <ArrowLeft className="w-3 h-3" />
                  </span>
                </div>
                <h3 className="font-heading font-bold text-base text-[#F7F4F1] group-hover:text-[#FF784D] transition-colors">
                  {tpl.title}
                </h3>
                <p className="text-xs text-[#AAA19A] mt-2 line-clamp-2 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-5 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-[#77706A]">
                <span>شامل ۱۰ ماده استاندارد حقوقی</span>
                <span className="text-[#35B982] flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  آماده امضا
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works Section */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="bg-[#171513] border border-white/10 rounded-3xl p-8 sm:p-12 space-y-10">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#F7F4F1]">
              مراحل انعقاد قرارداد امن در پیمانو
            </h2>
            <p className="text-xs sm:text-sm text-[#AAA19A]">
              چهار مرحله ساده و مطمئن از ثبت اولیه تا امضا و دریافت فایل نهایی
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '۱',
                title: 'تکمیل فرم قرارداد',
                desc: 'مشخصات پروژه، شرایط مالی، موعد تحویل و بندهای مورد نظر را با ویزارد هوشمند مشخص کنید.',
              },
              {
                step: '۲',
                title: 'احراز هویت طرف اول',
                desc: 'کارت ملی خود را بارگذاری کرده و ویدیوی سلفی با عبارت امنیتی اختصاصی ضبط نمایید.',
              },
              {
                step: '۳',
                title: 'دعوت از طرف دوم',
                desc: 'لینک اختصاصی را برای کارفرما یا طرف دوم ارسال فرمایید تا او نیز احراز هویت را انجام دهد.',
              },
              {
                step: '۴',
                title: 'امضای الکترونیک و دانلود',
                desc: 'طرفین نسخه یکسان قرارداد را تایید و امضا کرده و نسخه مهر شده PDF/DOCX را دریافت می‌کنند.',
              },
            ].map((item) => (
              <div key={item.step} className="bg-[#100F0E] rounded-2xl p-5 border border-white/10 space-y-3 text-right">
                <div className="w-8 h-8 rounded-xl bg-[#FF784D] text-[#100F0E] font-black text-sm flex items-center justify-center font-mono">
                  {toPersianDigits(item.step)}
                </div>
                <h3 className="font-heading font-bold text-sm text-[#F7F4F1]">{item.title}</h3>
                <p className="text-xs text-[#AAA19A] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-3">
          <div className="p-3 rounded-2xl bg-[#FF784D]/10 text-[#FF784D] w-fit">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
            اعتبارسنجی ویدئویی واقعی
          </h3>
          <p className="text-xs text-[#AAA19A] leading-relaxed">
            بر خلاف امضاهای ساده و بدون اعتبار، در پیمانو هویت هر دو طرف از طریق ویدیوی زنده با عبارت امنیتی تصادفی بررسی و توسط کارشناسان تایید می‌گردد.
          </p>
        </div>

        <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-3">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-400 w-fit">
            <Lock className="w-6 h-6" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
            تغییرناپذیری با هش SHA-256
          </h3>
          <p className="text-xs text-[#AAA19A] leading-relaxed">
            پس از تایید قرارداد، هش رمزنگاری‌شده آن ثبت و قفل می‌شود. هرگونه دستکاری احتمالی در آینده سند را نامعتبر می‌سازد.
          </p>
        </div>

        <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-3">
          <div className="p-3 rounded-2xl bg-[#35B982]/10 text-[#35B982] w-fit">
            <Download className="w-6 h-6" />
          </div>
          <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
            خروجی رسمی PDF و Word
          </h3>
          <p className="text-xs text-[#AAA19A] leading-relaxed">
            قراردادهای نهایی با فونت‌های اصیل فارسی (لحظه و کلمه) با استاندارد چاپ در قالب فایل‌های PDF و DOCX قابل دانلود است.
          </p>
        </div>
      </section>
    </div>
  );
};
