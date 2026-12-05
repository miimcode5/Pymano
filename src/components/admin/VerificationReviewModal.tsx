import React, { useState } from 'react';
import { VerificationRequest } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { VerificationStatusBadge } from '@/components/verification/VerificationStatusBadge';
import { ShieldCheck, XCircle, RefreshCw, Clock, FileText, User, Video, ShieldAlert } from 'lucide-react';
import { toPersianDigits } from '@/utils/formatters';

interface ReviewModalProps {
  request: VerificationRequest | null;
  onClose: () => void;
  onDecision: (
    id: string,
    status: 'approved' | 'rejected' | 'resubmission_required',
    notes?: string,
    rejectionReason?: string
  ) => void;
}

export const VerificationReviewModal: React.FC<ReviewModalProps> = ({
  request,
  onClose,
  onDecision,
}) => {
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected' | 'resubmission_required' | null>(null);
  const [notes, setNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!request) return null;

  const handleSubmitDecision = () => {
    if (!decisionType) return;
    setIsSubmitting(true);
    setTimeout(() => {
      onDecision(request.id, decisionType, notes, rejectionReason);
      setIsSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <span>بررسی درخواست احراز هویت:</span>
          <span className="font-mono text-[#FF784D]">{request.reference_id}</span>
        </div>
      }
      description={`مربوط به کاربر ${request.user_name} (${request.user_email})`}
      maxWidth="2xl"
    >
      <div className="space-y-6 text-right font-sans">
        {/* User and Contract Summary */}
        <div className="bg-[#100F0E] rounded-xl p-4 border border-white/10 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#AAA19A]">وضعیت فعلی درخواست:</span>
            <VerificationStatusBadge status={request.status} size="sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#AAA19A]">تاریخ ارسال:</span>
            <span className="font-mono text-[#F7F4F1]">{toPersianDigits(request.created_at)}</span>
          </div>
          {request.contract_title && (
            <div className="flex items-center justify-between">
              <span className="text-[#AAA19A]">قرارداد مرتبط:</span>
              <span className="text-[#FF784D] font-bold">{request.contract_title}</span>
            </div>
          )}
        </div>

        {/* Security Challenge Phrase */}
        <div className="bg-[#201C19] border border-[#FF784D]/30 rounded-xl p-4 space-y-1">
          <span className="text-[11px] font-bold text-[#FF784D] block">
            عبارت امنیتی تخصیص‌یافته به این کاربر:
          </span>
          <p className="text-xs text-[#F7F4F1] font-heading font-medium leading-relaxed">
            «{request.challenge_phrase}»
          </p>
        </div>

        {/* Uploaded Documents Preview */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#AAA19A] flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-[#FF784D]" />
            تصاویر مدارک هویتی ارسالی:
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#100F0E] p-2 flex flex-col items-center">
              <span className="text-[11px] text-[#AAA19A] mb-1.5 font-bold">روی کارت ملی</span>
              <div className="w-full aspect-[16/10] bg-[#171513] rounded-lg overflow-hidden flex items-center justify-center border border-white/5">
                {request.document_front_url ? (
                  <img
                    src={request.document_front_url}
                    alt="کارت ملی"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#77706A]">تصویر ثبت نشده</span>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#100F0E] p-2 flex flex-col items-center">
              <span className="text-[11px] text-[#AAA19A] mb-1.5 font-bold">ویدیوی سلفی با عبارت</span>
              <div className="w-full aspect-[16/10] bg-[#171513] rounded-lg overflow-hidden flex flex-col items-center justify-center border border-white/5 p-4 text-center">
                <Video className="w-8 h-8 text-[#FF784D] mb-1" />
                <span className="text-[11px] text-[#F7F4F1] font-bold">ویدیوی ضبط‌شده کاربر</span>
                <span className="text-[10px] text-[#35B982] mt-0.5">آماده بازبینی امن</span>
              </div>
            </div>
          </div>
        </div>

        {/* Previous Reviewer Notes if any */}
        {request.reviewer_notes && (
          <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1">
            <span className="text-[#AAA19A] font-bold block">یادداشت قبلی کارشناس:</span>
            <p className="text-[#F7F4F1]">{request.reviewer_notes}</p>
          </div>
        )}

        {/* Decision Selection */}
        <div className="space-y-3 pt-2 border-t border-white/10">
          <label className="block text-xs font-bold text-[#F7F4F1]">
            تصمیم کارشناسی برای این درخواست:
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setDecisionType('approved')}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                decisionType === 'approved'
                  ? 'bg-[#35B982] text-[#100F0E] border-[#35B982]'
                  : 'bg-white/5 border-white/10 text-[#35B982] hover:bg-[#35B982]/10'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              تأیید قطعی هویت
            </button>

            <button
              type="button"
              onClick={() => setDecisionType('rejected')}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                decisionType === 'rejected'
                  ? 'bg-[#E45E58] text-white border-[#E45E58]'
                  : 'bg-white/5 border-white/10 text-[#E45E58] hover:bg-[#E45E58]/10'
              }`}
            >
              <XCircle className="w-4 h-4" />
              رد درخواست
            </button>

            <button
              type="button"
              onClick={() => setDecisionType('resubmission_required')}
              className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                decisionType === 'resubmission_required'
                  ? 'bg-[#F2B84B] text-[#100F0E] border-[#F2B84B]'
                  : 'bg-white/5 border-white/10 text-[#F2B84B] hover:bg-[#F2B84B]/10'
              }`}
            >
              <RefreshCw className="w-4 h-4" />
              درخواست ارسال مجدد
            </button>
          </div>

          {/* Conditional Input for Rejection / Resubmission reason */}
          {decisionType === 'rejected' && (
            <div className="space-y-1.5 animate-fadeIn">
              <label className="block text-xs font-bold text-[#E45E58]">
                علت دقیق رد درخواست (به کاربر ابلاغ می‌گردد) <span className="text-[#FF784D]">*</span>
              </label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="مثال: عدم تطابق چهره در ویدیو با تصویر کارت ملی..."
                className="w-full bg-[#100F0E] border border-[#E45E58]/40 rounded-xl p-2.5 text-xs text-[#F7F4F1] focus:outline-none focus:border-[#E45E58] resize-none"
              />
            </div>
          )}

          {decisionType === 'resubmission_required' && (
            <div className="space-y-1.5 animate-fadeIn">
              <label className="block text-xs font-bold text-[#F2B84B]">
                توضیحات نقص مدارک و موارد نیازمند اصلاح:
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: تصویر کارت ملی مات است، لطفاً مجدداً با نور کافی عکس بگیرید..."
                className="w-full bg-[#100F0E] border border-[#F2B84B]/40 rounded-xl p-2.5 text-xs text-[#F7F4F1] focus:outline-none focus:border-[#F2B84B] resize-none"
              />
            </div>
          )}

          {decisionType === 'approved' && (
            <div className="space-y-1.5 animate-fadeIn">
              <label className="block text-xs font-bold text-[#35B982]">
                یادداشت اداری (اختیاری جهت درج در پرونده):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مدارک با موفقیت احراز اصالت شد."
                className="w-full bg-[#100F0E] border border-white/10 rounded-xl p-2.5 text-xs text-[#F7F4F1] focus:outline-none focus:border-[#35B982]"
              />
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <Button variant="tertiary" size="sm" onClick={onClose}>
            بستن
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!decisionType || (decisionType === 'rejected' && !rejectionReason.trim())}
            isLoading={isSubmitting}
            onClick={handleSubmitDecision}
          >
            ثبت تصمیم کارشناسی
          </Button>
        </div>
      </div>
    </Modal>
  );
};
