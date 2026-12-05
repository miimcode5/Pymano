import React, { useState } from 'react';
import { ContractData } from '@/types';
import { ContractDocumentView } from './ContractDocumentView';
import { Button } from '@/components/common/Button';
import { ExportService } from '@/services/exportService';
import { Download, Printer, ShieldCheck, FileCheck, ArrowRight, Check } from 'lucide-react';

interface Step6Props {
  contract: ContractData;
  onProceedToVerification: () => void;
  isAutosaving?: boolean;
}

export const Step6Preview: React.FC<Step6Props> = ({
  contract,
  onProceedToVerification,
  isAutosaving = false,
}) => {
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  const handleDownloadDocx = async () => {
    try {
      setIsExportingDocx(true);
      const blob = await ExportService.generateDocx(contract);
      ExportService.downloadFile(blob, `${contract.reference_no}-${contract.title}.docx`);
    } catch (e) {
      console.error('Failed to generate docx', e);
    } finally {
      setIsExportingDocx(false);
    }
  };

  const handlePrint = () => {
    ExportService.printContract('peymano-contract-paper');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto text-right">
      {/* Top Banner & Status */}
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#FF784D] font-bold">خروجی و دانلود</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF784D]" />
            <span className="text-xs text-[#AAA19A]">
              {isAutosaving ? 'درحال ذخیره تغییرات...' : 'پیش‌نویس ذخیره شد'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-black text-[#F7F4F1] mt-1">
            پیش‌نمایش رسمی قرارداد
          </h2>
          <p className="text-xs text-[#AAA19A] mt-0.5">
            متن زیر نسخه دقیق و قابل استناد قرارداد شماست. می‌توانید آن را پرینت نموده، به صورت Word یا PDF دانلود کنید.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleDownloadDocx}
            isLoading={isExportingDocx}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            دانلود Word (DOCX)
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={handlePrint}
            icon={<Printer className="w-3.5 h-3.5" />}
          >
            پرینت / PDF
          </Button>
        </div>
      </div>

      {/* Visual Contract Document Paper */}
      <ContractDocumentView contract={contract} id="peymano-contract-paper" />

      {/* Verification Notice and Next Step Call to Action */}
      <div className="bg-gradient-to-l from-[#FF784D]/10 via-[#201C19] to-[#171513] border border-[#FF784D]/30 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-glow">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-[#FF784D]/20 text-[#FF784D] shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
              مرحله بعدی: احراز هویت تصویری و ویدیویی طرف اول
            </h3>
            <p className="text-xs text-[#AAA19A] mt-1 leading-relaxed">
              برای قانونی شدن و امکان ارسال لینک دعوت اختصاصی به طرف دوم، تصویر کارت ملی و یک ویدیوی ۵ ثانیه‌ای سلفی توسط شما ثبت خواهد شد تا توسط کارشناسان پیمانو تایید گردد.
            </p>
          </div>
        </div>

        <Button
          size="lg"
          variant="primary"
          onClick={onProceedToVerification}
          icon={<ArrowRight className="w-4 h-4 rotate-180" />}
          className="w-full sm:w-auto whitespace-nowrap shadow-glow"
        >
          تایید و ورود به احراز هویت
        </Button>
      </div>
    </div>
  );
};
