import React from 'react';
import { ProjectInfo } from '@/types';
import { Briefcase, Calendar, Clock, RotateCcw, CheckSquare, Square } from 'lucide-react';

interface Step3Props {
  project: ProjectInfo;
  onChange: (project: ProjectInfo) => void;
}

const AVAILABLE_DELIVERABLES = [
  'فایل برداری AI (ایلوستریتور اصلی)',
  'فایل برداری SVG (مناسب وب و توسعه دیجیتال)',
  'فایل برداری EPS (استاندارد چاپ صنعتی)',
  'فایل لایه‌باز PSD (فتوشاپ)',
  'خروجی شطرنجی PNG با کیفیت بالا و پس‌زمینه شفاف',
  'خروجی استاندارد چاپی PDF با تفکیک رنگ CMYK',
  'دفترچه راهنمای رنگ و مشخصات فنی (استایل‌گاید)',
  'پکیج فونت‌های اختصاصی پروژه',
  'مدل و رندرهای سه‌بعدی (3D Mockups)'
];

export const Step3ProjectInfo: React.FC<Step3Props> = ({ project, onChange }) => {
  const toggleDeliverable = (item: string) => {
    const current = project.deliverables || [];
    const exists = current.includes(item);
    const updated = exists ? current.filter((d) => d !== item) : [...current, item];
    onChange({ ...project, deliverables: updated });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-right">
      <div className="text-center max-w-xl mx-auto space-y-1">
        <h2 className="text-2xl font-heading font-black text-[#F7F4F1]">
          مشخصات پروژه، زمان‌بندی و خروجی‌ها
        </h2>
        <p className="text-xs text-[#AAA19A]">
          محدوده دقیق خدمات، زمان تحویل و فرمت فایل‌های نهایی را تعیین نمایید.
        </p>
      </div>

      <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-5">
        {/* Project Title & Scope */}
        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
            نام کسب‌وکار / عنوان دقیق موضوع پروژه <span className="text-[#FF784D]">*</span>
          </label>
          <div className="relative">
            <Briefcase className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={project.title}
              onChange={(e) => onChange({ ...project, title: e.target.value })}
              placeholder="مثال: طراحی نشان تجاری و هویت بصری استارتاپ پیمان"
              className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
            شرح خدمات و دامنه وظایف (Scope of Work)
          </label>
          <textarea
            rows={3}
            value={project.scope_of_work}
            onChange={(e) => onChange({ ...project, scope_of_work: e.target.value })}
            placeholder="توضیح دهید مجری چه مراحلی از طراحی، ایده‌پردازی و توسعه را انجام خواهد داد..."
            className="w-full bg-[#100F0E] border border-white/10 rounded-xl p-3 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D] resize-none leading-relaxed"
          />
        </div>

        {/* Timeline Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-white/10">
          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
              مدت اجرای پروژه (روز کاری) <span className="text-[#FF784D]">*</span>
            </label>
            <div className="relative">
              <Clock className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                min={1}
                max={365}
                value={project.delivery_days || 14}
                onChange={(e) => onChange({ ...project, delivery_days: parseInt(e.target.value, 10) || 1 })}
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
              تاریخ شروع رسمی قرارداد
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={project.start_date || '۱۴۰۵/۰۹/۲۰'}
                onChange={(e) => onChange({ ...project, start_date: e.target.value })}
                placeholder="۱۴۰۵/۰۹/۲۰"
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
              تعداد مراحل اصلاح و ویرایش مجاز
            </label>
            <div className="relative">
              <RotateCcw className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                min={0}
                max={10}
                value={project.revision_stages || 2}
                onChange={(e) => onChange({ ...project, revision_stages: parseInt(e.target.value, 10) || 0 })}
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
              />
            </div>
          </div>
        </div>

        {/* Deliverables Checkboxes */}
        <div className="pt-3 border-t border-white/10">
          <label className="block text-xs font-bold text-[#F7F4F1] mb-2.5">
            تحویل و خروجی‌های نهایی پروژه (فرمت فایل‌ها):
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
            {AVAILABLE_DELIVERABLES.map((deliv) => {
              const isChecked = (project.deliverables || []).includes(deliv);
              return (
                <div
                  key={deliv}
                  onClick={() => toggleDeliverable(deliv)}
                  className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-all select-none ${
                    isChecked
                      ? 'bg-[#FF784D]/10 border-[#FF784D]/40 text-[#F7F4F1]'
                      : 'bg-[#100F0E] border-white/10 text-[#AAA19A] hover:border-white/20'
                  }`}
                >
                  <div
                    className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${
                      isChecked ? 'bg-[#FF784D] text-[#100F0E]' : 'border border-white/20'
                    }`}
                  >
                    {isChecked ? <CheckSquare className="w-3.5 h-3.5" /> : null}
                  </div>
                  <span className="text-xs">{deliv}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
