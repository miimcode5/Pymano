import React, { useState } from 'react';
import { ContractData, UserProfile } from '@/types';
import { Button } from '@/components/common/Button';
import { LogoFull } from '@/brand/LogoFull';
import { DocumentUpload } from '@/components/verification/DocumentUpload';
import { VideoVerification } from '@/components/verification/VideoVerification';
import { toPersianDigits, formatPriceTomans, formatJalaliDate } from '@/utils/formatters';
import { generateChallengePhrase, generateReferenceId, generateUUID } from '@/utils/crypto';
import { 
  ShieldCheck, 
  CheckCircle2, 
  UserCheck, 
  FileText, 
  ArrowLeft, 
  Clock, 
  User, 
  CreditCard, 
  Phone 
} from 'lucide-react';

interface InvitePageProps {
  token: string;
  contracts: ContractData[];
  onAcceptAndSubmit: (contractId: string, partyTwoData: any, verificationReq: any) => void;
  onNavigateHome: () => void;
}

export const InvitePage: React.FC<InvitePageProps> = ({
  token,
  contracts,
  onAcceptAndSubmit,
  onNavigateHome,
}) => {
  // Find contract by token or fallback to the first active contract
  const contract =
    contracts.find((c) => c.invitation_token === token) ||
    contracts.find((c) => c.status === 'waiting_for_second_party') ||
    contracts[0];

  const [step, setStep] = useState<'welcome' | 'profile' | 'verification' | 'completed'>('welcome');
  const [secondPartyName, setSecondPartyName] = useState(contract?.parties.second_party.name || '');
  const [secondPartyNationalId, setSecondPartyNationalId] = useState(contract?.parties.second_party.national_id || '');
  const [secondPartyPhone, setSecondPartyPhone] = useState(contract?.parties.second_party.phone || '');

  // Verification state
  const [frontImage, setFrontImage] = useState<string | null>(null);
  const [backImage, setBackImage] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [{ phrase, securityCode }] = useState(() =>
    generateChallengePhrase(secondPartyName || 'طرف دوم')
  );

  if (!contract) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 rounded-3xl bg-[#171513] border border-white/10 text-center space-y-4">
        <h2 className="text-xl font-heading font-bold text-[#E45E58]">لینک دعوت نامعتبر یا منقضی است</h2>
        <p className="text-xs text-[#AAA19A]">لطفاً از فرستنده قرارداد بخواهید لینک دعوت جدیدی برای شما ارسال کند.</p>
        <Button variant="primary" onClick={onNavigateHome}>بازگشت به پیمانو</Button>
      </div>
    );
  }

  const handleFinishVerification = () => {
    setIsSubmitting(true);
    setTimeout(() => {
      const vrf = {
        id: generateUUID(),
        reference_id: generateReferenceId('VRF'),
        user_id: `usr-party-two-${Date.now()}`,
        user_name: secondPartyName,
        user_email: `${secondPartyPhone}@user.peymano.ir`,
        contract_id: contract.id,
        contract_title: contract.title,
        status: 'submitted',
        document_front_url: frontImage || undefined,
        document_back_url: backImage || undefined,
        video_url: videoUrl || undefined,
        challenge_phrase: phrase,
        created_at: new Date().toLocaleDateString('fa-IR'),
      };

      onAcceptAndSubmit(
        contract.id,
        {
          name: secondPartyName,
          national_id: secondPartyNationalId,
          phone: secondPartyPhone,
        },
        vrf
      );

      setIsSubmitting(false);
      setStep('completed');
    }, 700);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 text-right font-sans">
      {/* Top Header */}
      <div className="text-center space-y-3">
        <div className="flex justify-center">
          <LogoFull size="md" showSubtitle={false} />
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF784D]/10 text-[#FF784D] text-xs font-bold border border-[#FF784D]/20">
          <UserCheck className="w-3.5 h-3.5" />
          <span>دعوتنامه رسمی انعقاد قرارداد در سامانه پیمانو</span>
        </div>
      </div>

      {step === 'welcome' && (
        <div className="bg-[#171513] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-card">
          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-heading font-black text-[#F7F4F1]">
              دعوت به همکاری در پروژه «{contract.title}»
            </h2>
            <p className="text-xs sm:text-sm text-[#AAA19A] leading-relaxed">
              شما توسط <strong>{contract.parties.first_party.name}</strong> جهت بررسی و امضای رسمی این قرارداد دعوت شده‌اید.
            </p>
          </div>

          {/* Contract Overview Box */}
          <div className="p-4 rounded-2xl bg-[#100F0E] border border-white/10 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#AAA19A]">شماره قرارداد:</span>
              <span className="font-mono text-[#FF784D] font-bold">{contract.reference_no}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA19A]">مبلغ توافق‌شده:</span>
              <span className="font-bold text-[#35B982] font-mono">{formatPriceTomans(contract.financial.total_amount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA19A]">مدت زمان اجرا:</span>
              <span>{toPersianDigits(contract.project.delivery_days)} روز کاری</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#AAA19A]">موضوع کار:</span>
              <span className="text-[#F7F4F1] font-bold">{contract.template_title}</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300 leading-relaxed flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <span>
              جهت حفظ حقوق شما و قانونی بودن قرارداد، احراز هویت اولیه شامل درج شماره ملی و ویدیوی سلفی کوتاه الزامی است.
            </span>
          </div>

          <div className="flex justify-end pt-2">
            <Button
              variant="primary"
              size="lg"
              onClick={() => setStep('profile')}
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="end"
              className="w-full sm:w-auto px-8 shadow-glow"
            >
              شروع فرآیند احراز هویت و پذیرش دعوت
            </Button>
          </div>
        </div>
      )}

      {step === 'profile' && (
        <div className="bg-[#171513] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-heading font-bold text-[#F7F4F1]">
              مرحله اول: تکمیل اطلاعات هویتی طرف دوم
            </h2>
            <p className="text-xs text-[#AAA19A]">
              اطلاعات زیر عینا در متن رسمی قرارداد درج خواهد شد.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                نام و نام خانوادگی کامل:
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={secondPartyName}
                  onChange={(e) => setSecondPartyName(e.target.value)}
                  placeholder="مثال: امیررضا ابراهیمی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                کد ملی ۱۰ رقمی:
              </label>
              <div className="relative">
                <CreditCard className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  maxLength={10}
                  value={secondPartyNationalId}
                  onChange={(e) => setSecondPartyNationalId(e.target.value)}
                  placeholder="کد ملی ۱۰ رقمی"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#AAA19A] mb-1.5">
                شماره تلفن همراه:
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={11}
                  value={secondPartyPhone}
                  onChange={(e) => setSecondPartyPhone(e.target.value)}
                  placeholder="09121234567"
                  className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] font-mono focus:outline-none focus:border-[#FF784D]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <Button variant="tertiary" size="sm" onClick={() => setStep('welcome')}>
              مرحله قبل
            </Button>
            <Button
              variant="primary"
              size="md"
              disabled={!secondPartyName.trim() || !secondPartyPhone.trim()}
              onClick={() => setStep('verification')}
              icon={<ArrowLeft className="w-4 h-4" />}
              iconPosition="end"
            >
              مرحله بعد: ضبط ویدیوی تایید هویت
            </Button>
          </div>
        </div>
      )}

      {step === 'verification' && (
        <div className="space-y-6">
          <DocumentUpload
            frontImage={frontImage}
            backImage={backImage}
            onFrontChange={setFrontImage}
            onBackChange={setBackImage}
          />

          <VideoVerification
            challengePhrase={phrase}
            securityCode={securityCode}
            recordedVideoUrl={videoUrl}
            onVideoRecorded={(blob, url) => setVideoUrl(url)}
          />

          <div className="flex items-center justify-between pt-4">
            <Button variant="secondary" size="sm" onClick={() => setStep('profile')}>
              مرحله قبل
            </Button>
            <Button
              variant="primary"
              size="lg"
              disabled={!frontImage || isSubmitting}
              isLoading={isSubmitting}
              onClick={handleFinishVerification}
              className="shadow-glow"
            >
              ارسال مدارک و پذیرش نهایی
            </Button>
          </div>
        </div>
      )}

      {step === 'completed' && (
        <div className="bg-[#171513] border border-[#35B982]/30 rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-glow">
          <div className="w-20 h-20 rounded-full bg-[#35B982]/15 text-[#35B982] mx-auto flex items-center justify-center animate-bounce">
            <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-heading font-black text-[#F7F4F1]">
              مدارک هویتی شما با موفقیت ثبت شد
            </h2>
            <p className="text-xs sm:text-sm text-[#AAA19A] max-w-md mx-auto leading-relaxed">
              کارشناسان پیمانو درخواست شما را بررسی نموده و پس از تایید هویت، قرارداد جهت امضای نهایی آماده خواهد بود.
            </p>
          </div>

          <Button variant="primary" onClick={onNavigateHome} className="px-8">
            ورود به صفحه اصلی پیمانو
          </Button>
        </div>
      )}
    </div>
  );
};
