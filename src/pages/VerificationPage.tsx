import React, { useState } from 'react';
import { UserProfile, IdentityProfile, VerificationRequest, ContractData } from '@/types';
import { DocumentUpload } from '@/components/verification/DocumentUpload';
import { VideoVerification } from '@/components/verification/VideoVerification';
import { VerificationStatusBadge } from '@/components/verification/VerificationStatusBadge';
import { Button } from '@/components/common/Button';
import { generateChallengePhrase, generateReferenceId, generateUUID } from '@/utils/crypto';
import { toPersianDigits } from '@/utils/formatters';
import { ShieldCheck, CheckCircle2, AlertCircle, ArrowLeft, ArrowRight, Clock, Shield, Sparkles } from 'lucide-react';

interface VerificationPageProps {
  currentUser: UserProfile;
  identityProfile: IdentityProfile;
  existingRequest?: VerificationRequest | null;
  targetContract?: ContractData | null;
  onSubmitVerification: (request: VerificationRequest) => void;
  onNavigateHome: () => void;
}

export const VerificationPage: React.FC<VerificationPageProps> = ({
  currentUser,
  identityProfile,
  existingRequest,
  targetContract,
  onSubmitVerification,
  onNavigateHome,
}) => {
  const [stage, setStage] = useState<'documents' | 'video' | 'review' | 'submitted'>(
    existingRequest && existingRequest.status !== 'not_started' ? 'submitted' : 'documents'
  );

  const [frontImage, setFrontImage] = useState<string | null>(existingRequest?.document_front_url || null);
  const [backImage, setBackImage] = useState<string | null>(existingRequest?.document_back_url || null);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(existingRequest?.video_url || null);
  const [consentChecked, setConsentChecked] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedRefId, setSubmittedRefId] = useState<string>(existingRequest?.reference_id || '');

  // Generate randomized security challenge
  const [{ phrase, securityCode }] = useState(() =>
    generateChallengePhrase(identityProfile.legal_name || currentUser.full_name)
  );

  const handleSubmit = () => {
    if (!frontImage || !consentChecked) return;
    setIsSubmitting(true);

    const refId = generateReferenceId('VRF');
    setSubmittedRefId(refId);

    setTimeout(() => {
      const newRequest: VerificationRequest = {
        id: generateUUID(),
        reference_id: refId,
        user_id: currentUser.id,
        user_name: identityProfile.legal_name || currentUser.full_name,
        user_email: currentUser.email,
        contract_id: targetContract?.id,
        contract_title: targetContract?.title,
        status: 'submitted',
        document_front_url: frontImage,
        document_back_url: backImage || undefined,
        video_url: recordedVideoUrl || undefined,
        challenge_phrase: phrase,
        created_at: new Date().toLocaleDateString('fa-IR'),
      };

      onSubmitVerification(newRequest);
      setIsSubmitting(false);
      setStage('submitted');
    }, 800);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 text-right">
      {/* Top Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF784D]/10 text-[#FF784D] text-xs font-bold border border-[#FF784D]/25">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>احراز هویت دومرحله‌ای اختصاصی پیمانو</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#F7F4F1]">
          اعتبارسنجی هویتی و امنیتی طرفین
        </h1>
        <p className="text-xs sm:text-sm text-[#AAA19A] max-w-xl mx-auto leading-relaxed">
          جهت تضمین قابلیت پیگیری حقوقی قرارداد و جلوگیری از هرگونه سوءاستفاده، هویت کاربران با تطبیق مدرک رسمی و ویدیوی زنده تأیید می‌گردد.
        </p>
      </div>

      {/* Stage Stepper Tabs (if not yet final submitted) */}
      {stage !== 'submitted' && (
        <div className="flex rounded-xl bg-[#171513] p-1 border border-white/10 text-xs">
          <button
            onClick={() => setStage('documents')}
            className={`flex-1 py-2 rounded-lg font-bold transition-colors cursor-pointer ${
              stage === 'documents' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
            }`}
          >
            ۱. مدرک شناسایی
          </button>
          <button
            onClick={() => frontImage && setStage('video')}
            disabled={!frontImage}
            className={`flex-1 py-2 rounded-lg font-bold transition-colors disabled:opacity-40 cursor-pointer ${
              stage === 'video' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
            }`}
          >
            ۲. ویدیوی سلفی
          </button>
          <button
            onClick={() => frontImage && setStage('review')}
            disabled={!frontImage}
            className={`flex-1 py-2 rounded-lg font-bold transition-colors disabled:opacity-40 cursor-pointer ${
              stage === 'review' ? 'bg-[#FF784D] text-[#100F0E]' : 'text-[#AAA19A]'
            }`}
          >
            ۳. مرور و ارسال نهایی
          </button>
        </div>
      )}

      {/* Stage 1: Document Upload */}
      {stage === 'documents' && (
        <div className="space-y-6">
          <DocumentUpload
            frontImage={frontImage}
            backImage={backImage}
            onFrontChange={setFrontImage}
            onBackChange={setBackImage}
          />

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <Button variant="tertiary" size="sm" onClick={onNavigateHome}>
              انصراف
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={!frontImage}
              onClick={() => setStage('video')}
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="end"
            >
              مرحله بعد: ویدیوی سلفی
            </Button>
          </div>
        </div>
      )}

      {/* Stage 2: Video Selfie Recording */}
      {stage === 'video' && (
        <div className="space-y-6">
          <VideoVerification
            challengePhrase={phrase}
            securityCode={securityCode}
            recordedVideoUrl={recordedVideoUrl}
            onVideoRecorded={(blob, url) => setRecordedVideoUrl(url)}
          />

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStage('documents')}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              مرحله قبل
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={() => setStage('review')}
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="end"
            >
              مرحله بعد: تایید و ارسال
            </Button>
          </div>
        </div>
      )}

      {/* Stage 3: Review and Final Consent */}
      {stage === 'review' && (
        <div className="space-y-6">
          <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-4">
            <h3 className="font-heading font-bold text-base text-[#F7F4F1] pb-3 border-b border-white/10">
              خلاصه اطلاعات ارسالی جهت احراز هویت
            </h3>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#AAA19A]">نام متقاضی:</span>
                <span className="font-bold text-[#F7F4F1]">{identityProfile.legal_name || currentUser.full_name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#AAA19A]">کد ملی:</span>
                <span className="font-mono text-[#F7F4F1]">{toPersianDigits(identityProfile.national_id || '0041231836')}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#AAA19A]">وضعیت مدارک:</span>
                <span className="text-[#35B982] font-bold">تصویر کارت ملی بارگذاری شده</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#AAA19A]">ویدیوی سلفی:</span>
                <span className="text-[#35B982] font-bold">ویدیوی سلفی امن آماده بازبینی</span>
              </div>
            </div>

            {/* Legal Consent Checkbox */}
            <div className="pt-4 border-t border-white/10">
              <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#201C19] border border-white/10 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded text-[#FF784D] accent-[#FF784D] focus:ring-0 cursor-pointer"
                />
                <span className="text-xs text-[#AAA19A] leading-relaxed">
                  اینجانب با آگاهی کامل از قوانین جرایم رایانه‌ای و تعهدات حقوقی، صحت کلیه اطلاعات و مدارک ارائه‌شده را تایید نموده و مسئولیت قانونی هرگونه مغایرت را شخصاً بر عهده می‌گیرم.
                </span>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setStage('video')}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              مرحله قبل
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={!consentChecked || isSubmitting}
              isLoading={isSubmitting}
              onClick={handleSubmit}
              className="shadow-glow"
            >
              ارسال مدارک برای بررسی کارشناسان
            </Button>
          </div>
        </div>
      )}

      {/* Stage 4: Submitted Success Screen (Exact wording from Part 14) */}
      {stage === 'submitted' && (
        <div className="bg-[#171513] border border-[#35B982]/30 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-glow">
          <div className="w-20 h-20 rounded-full bg-[#35B982]/15 text-[#35B982] mx-auto flex items-center justify-center animate-bounce">
            <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#F7F4F1]">
              اطلاعات هویتی شما با موفقیت ارسال شد.
            </h2>
            <p className="text-base text-[#35B982] font-bold">
              درخواست شما در صف بررسی کارشناسان پیمانو قرار گرفت.
            </p>
            <p className="text-xs text-[#AAA19A] max-w-md mx-auto leading-relaxed mt-2">
              پس از تایید کارشناسان، وضعیت به صورت خودکار به روزرسانی شده و امکان دعوت طرف دوم و امضای نهایی برای شما فعال خواهد شد.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#100F0E] border border-white/10 max-w-sm mx-auto space-y-1">
            <span className="text-[11px] text-[#77706A] block">شناسه پیگیری یکتا (Reference Code):</span>
            <span className="text-lg font-mono font-black text-[#FF784D] tracking-wider">
              {submittedRefId || existingRequest?.reference_id || 'VRF-1405-9201'}
            </span>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              variant="primary"
              onClick={onNavigateHome}
              className="w-full sm:w-auto px-8"
            >
              بازگشت به داشبورد
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
