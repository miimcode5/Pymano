import React from 'react';
import { UserProfile, IdentityProfile, ContractData, VerificationRequest } from '@/types';
import { PixelAvatar } from '@/components/common/PixelAvatar';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { VerificationStatusBadge } from '@/components/verification/VerificationStatusBadge';
import { toPersianDigits, formatPriceTomans, formatJalaliDate } from '@/utils/formatters';
import { 
  PlusCircle, 
  FileText, 
  ShieldCheck, 
  Clock, 
  UserPlus, 
  CheckCircle2, 
  ArrowLeft, 
  AlertCircle,
  ExternalLink,
  Edit,
  Sparkles,
  Award
} from 'lucide-react';

interface DashboardPageProps {
  currentUser: UserProfile;
  identityProfile: IdentityProfile;
  contracts: ContractData[];
  verifications: VerificationRequest[];
  onNavigateTab: (tab: string, param?: string) => void;
  onOpenContractDetail: (contractId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currentUser,
  identityProfile,
  contracts,
  verifications,
  onNavigateTab,
  onOpenContractDetail,
}) => {
  // Real dynamic counts
  const totalContracts = contracts.length;
  const awaitingVerification = contracts.filter(
    (c) => c.status === 'waiting_for_identity_verification' || c.status === 'under_administrator_review'
  ).length;
  const awaitingSecondParty = contracts.filter((c) => c.status === 'waiting_for_second_party').length;
  const awaitingApproval = contracts.filter((c) => c.status === 'waiting_for_final_approval').length;
  const completedContracts = contracts.filter((c) => c.status === 'completed').length;

  // Active user verification request
  const myVerification = verifications.find((v) => v.user_id === currentUser.id) || verifications[0];

  const getContractStatusBadge = (status: ContractData['status']) => {
    switch (status) {
      case 'completed':
        return <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>منعقد و نهایی شده</Badge>;
      case 'waiting_for_final_approval':
        return <Badge variant="orange" size="sm" icon={<Clock className="w-3 h-3" />}>آماده امضای نهایی طرفین</Badge>;
      case 'waiting_for_second_party':
        return <Badge variant="info" size="sm" icon={<UserPlus className="w-3 h-3" />}>در انتظار احراز طرف دوم</Badge>;
      case 'under_administrator_review':
        return <Badge variant="warning" size="sm" icon={<Clock className="w-3 h-3" />}>درحال بررسی کارشناس</Badge>;
      case 'waiting_for_identity_verification':
        return <Badge variant="warning" size="sm" icon={<AlertCircle className="w-3 h-3" />}>نیازمند احراز هویت</Badge>;
      default:
        return <Badge variant="neutral" size="sm">پیش‌نویس</Badge>;
    }
  };

  return (
    <div className="space-y-8 text-right max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-[#171513] border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-card">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="relative">
            <PixelAvatar seed={currentUser.avatar_seed || currentUser.id} size={68} />
            {identityProfile.is_verified && (
              <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-[#35B982] text-[#100F0E] ring-2 ring-[#171513]" title="هویت قانونی تایید شده">
                <ShieldCheck className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-heading font-black text-[#F7F4F1]">
                سلام، {currentUser.full_name}
              </h1>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#FF784D]/15 text-[#FF784D] font-bold border border-[#FF784D]/25">
                پنل کاربری طراح
              </span>
            </div>
            <p className="text-xs text-[#AAA19A]">
              به سامانه پیمانو خوش آمدید. مدیریت قراردادها و احراز هویت‌های قانونی شما در این بخش انجام می‌شود.
            </p>
          </div>
        </div>

        {/* Quick CTAs */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <Button
            size="md"
            variant="primary"
            onClick={() => onNavigateTab('create')}
            icon={<PlusCircle className="w-4 h-4" />}
            className="shadow-glow"
          >
            تنظیم قرارداد جدید
          </Button>

          <Button
            size="md"
            variant="secondary"
            onClick={() => onNavigateTab('verification')}
            icon={<ShieldCheck className="w-4 h-4" />}
          >
            وضعیت احراز هویت
          </Button>
        </div>
      </div>

      {/* Identity Verification Warning Banner if not completed */}
      {!identityProfile.is_verified && (
        <div className="bg-gradient-to-l from-[#F2B84B]/10 via-[#201C19] to-[#171513] border border-[#F2B84B]/30 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#F2B84B]/20 text-[#F2B84B] shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-heading font-bold text-sm text-[#F7F4F1]">
                احراز هویت ویدیویی و کارت ملی شما هنوز نهایی نشده است
              </h4>
              <p className="text-xs text-[#AAA19A] mt-0.5">
                برای فعال‌سازی امضای قانونی قراردادها و ایجاد لینک دعوت طرف دوم، لطفاً فرآیند احراز هویت را کامل کنید.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={() => onNavigateTab('verification')}
          >
            تکمیل احراز هویت
          </Button>
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">قراردادهای من</span>
            <FileText className="w-4 h-4 text-[#FF784D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#F7F4F1]">
            {toPersianDigits(totalContracts)}
          </div>
          <span className="text-[10px] text-[#AAA19A] font-medium">مجموع قراردادهای ثبت‌شده</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">در انتظار احراز طرف دوم</span>
            <UserPlus className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black font-mono text-blue-400">
            {toPersianDigits(awaitingSecondParty)}
          </div>
          <span className="text-[10px] text-[#AAA19A] font-medium">لینک دعوت ارسال‌شده</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold text-[#FF784D]">در انتظار امضای نهایی</span>
            <Clock className="w-4 h-4 text-[#FF784D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#FF784D]">
            {toPersianDigits(awaitingApproval)}
          </div>
          <span className="text-[10px] text-[#FF784D] font-medium">هر دو طرف تایید هویت شده</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold text-[#35B982]">قراردادهای تکمیل‌شده</span>
            <CheckCircle2 className="w-4 h-4 text-[#35B982]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#35B982]">
            {toPersianDigits(completedContracts)}
          </div>
          <span className="text-[10px] text-[#35B982] font-medium">امضا و بایگانی دوجانبه</span>
        </Card>
      </div>

      {/* Recent Contracts Section */}
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div>
            <h3 className="font-heading font-bold text-lg text-[#F7F4F1]">
              قراردادهای اخیر من
            </h3>
            <p className="text-xs text-[#AAA19A]">
              لیست قراردادهای در جریان، پیش‌نویس‌ها و اسناد رسمی نهایی‌شده
            </p>
          </div>

          <Button
            size="sm"
            variant="tertiary"
            onClick={() => onNavigateTab('contracts')}
            icon={<ArrowLeft className="w-3.5 h-3.5" />}
            iconPosition="end"
          >
            مشاهده همه قراردادها
          </Button>
        </div>

        {/* Contracts List */}
        <div className="space-y-3.5">
          {contracts.map((contract) => (
            <div
              key={contract.id}
              onClick={() => onOpenContractDetail(contract.id)}
              className="p-4 rounded-xl border border-white/10 hover:border-[#FF784D]/40 bg-[#100F0E] hover:bg-[#201C19] transition-all duration-200 cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#FF784D]">
                    {contract.reference_no}
                  </span>
                  <span>•</span>
                  <span className="text-xs text-[#AAA19A]">{contract.template_title}</span>
                </div>
                <h4 className="font-heading font-bold text-sm text-[#F7F4F1] truncate">
                  {contract.title}
                </h4>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#AAA19A]">
                  <span>طرف دوم: <strong className="text-[#F7F4F1]">{contract.parties.second_party.name}</strong></span>
                  <span>•</span>
                  <span>مبلغ: <strong className="text-[#F7F4F1] font-mono">{formatPriceTomans(contract.financial.total_amount)}</strong></span>
                  <span>•</span>
                  <span>تاریخ: <strong className="font-mono">{formatJalaliDate(contract.created_at)}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {getContractStatusBadge(contract.status)}
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenContractDetail(contract.id);
                  }}
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                >
                  مشاهده و مدیریت
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
