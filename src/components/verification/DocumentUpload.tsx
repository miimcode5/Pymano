import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle2, AlertCircle, FileImage, Trash2, Shield } from 'lucide-react';
import { Button } from '@/components/common/Button';

interface DocumentUploadProps {
  frontImage: string | null;
  backImage: string | null;
  onFrontChange: (dataUrl: string | null) => void;
  onBackChange: (dataUrl: string | null) => void;
}

export const DocumentUpload: React.FC<DocumentUploadProps> = ({
  frontImage,
  backImage,
  onFrontChange,
  onBackChange,
}) => {
  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFile = (
    file: File | undefined,
    callback: (res: string | null) => void
  ) => {
    setErrorMsg(null);
    if (!file) return;

    // Validate type (JPG, PNG, WebP)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('فرمت فایل نامعتبر است. لطفاً فایل تصویری با فرمت JPG، PNG یا WebP بارگذاری فرمایید.');
      return;
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg('حجم تصویر بیش از حد مجاز است. حداکثر حجم فایل ۵ مگابایت می‌باشد.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      callback(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-6 text-right">
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-5 space-y-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#FF784D]/10 text-[#FF784D]">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
              مرحله اول: بارگذاری تصویر مدرک شناسایی رسمی
            </h3>
            <p className="text-xs text-[#AAA19A]">
              کارت هوشمند ملی (روی و پشت) یا صفحه اول گذرنامه معتبر را با وضوح بالا بارگذاری نمایید.
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-[#E45E58]/10 border border-[#E45E58]/25 text-[#E45E58] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        {/* Front of ID */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#F7F4F1]">
            تصویر روی کارت ملی / صفحه اول گذرنامه <span className="text-[#FF784D]">*</span>
          </label>

          <input
            type="file"
            ref={frontInputRef}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0], onFrontChange)}
          />

          {frontImage ? (
            <div className="relative rounded-2xl overflow-hidden border border-[#35B982]/40 bg-[#201C19] aspect-[16/10] flex items-center justify-center group">
              <img
                src={frontImage}
                alt="تصویر روی کارت ملی"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => frontInputRef.current?.click()}
                >
                  تعویض فایل
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onFrontChange(null)}
                  icon={<Trash2 className="w-4 h-4" />}
                >
                  حذف
                </Button>
              </div>
              <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-[#35B982] text-[#100F0E] text-[10px] font-bold flex items-center gap-1 shadow-md">
                <CheckCircle2 className="w-3 h-3" />
                بارگذاری شد
              </div>
            </div>
          ) : (
            <div
              onClick={() => frontInputRef.current?.click()}
              className="border-2 border-dashed border-white/15 hover:border-[#FF784D]/50 bg-[#171513] hover:bg-[#201C19] rounded-2xl aspect-[16/10] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all duration-200 group"
            >
              <div className="w-12 h-12 rounded-full bg-white/5 group-hover:bg-[#FF784D]/10 text-[#AAA19A] group-hover:text-[#FF784D] flex items-center justify-center transition-colors mb-2">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-[#F7F4F1]">
                کلیک کنید یا فایل را بکشید و رها کنید
              </p>
              <p className="text-[10px] text-[#77706A] mt-1">
                JPG، PNG یا WebP تا حداکثر ۵ مگابایت
              </p>
            </div>
          )}
        </div>

        {/* Back of ID */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#F7F4F1]">
            تصویر پشت کارت ملی (اختیاری جهت بررسی دقیق‌تر)
          </label>

          <input
            type="file"
            ref={backInputRef}
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0], onBackChange)}
          />

          {backImage ? (
            <div className="relative rounded-2xl overflow-hidden border border-[#35B982]/40 bg-[#201C19] aspect-[16/10] flex items-center justify-center group">
              <img
                src={backImage}
                alt="تصویر پشت کارت ملی"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => backInputRef.current?.click()}
                >
                  تعویض فایل
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => onBackChange(null)}
                  icon={<Trash2 className="w-4 h-4" />}
                >
                  حذف
                </Button>
              </div>
              <div className="absolute top-2 right-2 px-2 py-1 rounded-md bg-[#35B982] text-[#100F0E] text-[10px] font-bold flex items-center gap-1 shadow-md">
                <CheckCircle2 className="w-3 h-3" />
                بارگذاری شد
              </div>
            </div>
          ) : (
            <div
              onClick={() => backInputRef.current?.click()}
              className="border-2 border-dashed border-white/15 hover:border-[#FF784D]/50 bg-[#171513] hover:bg-[#201C19] rounded-2xl aspect-[16/10] flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-all duration-200 group"
            >
              <div className="w-12 h-12 rounded-full bg-white/5 group-hover:bg-[#FF784D]/10 text-[#AAA19A] group-hover:text-[#FF784D] flex items-center justify-center transition-colors mb-2">
                <FileImage className="w-6 h-6" />
              </div>
              <p className="text-xs font-bold text-[#F7F4F1]">
                بارگذاری تصویر پشت کارت ملی
              </p>
              <p className="text-[10px] text-[#77706A] mt-1">
                کیفیت خوانا بدون انعکاس نور
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Security Tip */}
      <div className="p-3.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#AAA19A] leading-relaxed flex items-center gap-2">
        <Shield className="w-4 h-4 text-[#35B982] shrink-0" />
        <span>کلیه مدارک ارسالی در فضای ذخیره‌سازی ابری خصوصی و رمزگذاری‌شده ذخیره گردیده و صرفاً توسط کارشناسان ذی‌صلاح بررسی می‌شود.</span>
      </div>
    </div>
  );
};
