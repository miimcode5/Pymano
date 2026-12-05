import React, { useState } from 'react';
import { ContractData } from '@/types';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { toPersianDigits, formatPriceTomans, formatJalaliDate } from '@/utils/formatters';
import { 
  FileText, 
  PlusCircle, 
  Search, 
  CheckCircle2, 
  Clock, 
  UserPlus, 
  AlertCircle, 
  ExternalLink,
  Download
} from 'lucide-react';

interface ContractsPageProps {
  contracts: ContractData[];
  onOpenContractDetail: (id: string) => void;
  onCreateNewContract: () => void;
}

export const ContractsPage: React.FC<ContractsPageProps> = ({
  contracts,
  onOpenContractDetail,
  onCreateNewContract,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in_progress' | 'awaiting_approval' | 'completed'>('all');

  const filtered = contracts.filter((c) => {
    const matchesSearch =
      c.title.includes(searchTerm) ||
      c.reference_no.includes(searchTerm) ||
      c.parties.second_party.name.includes(searchTerm);

    if (!matchesSearch) return false;

    if (statusFilter === 'in_progress') {
      return (
        c.status === 'draft' ||
        c.status === 'waiting_for_identity_verification' ||
        c.status === 'under_administrator_review' ||
        c.status === 'waiting_for_second_party'
      );
    }
    if (statusFilter === 'awaiting_approval') {
      return c.status === 'waiting_for_final_approval' || c.status === 'partially_approved';
    }
    if (statusFilter === 'completed') {
      return c.status === 'completed';
    }
    return true;
  });

  const getContractStatusBadge = (status: ContractData['status']) => {
    switch (status) {
      case 'completed':
        return <Badge variant="success" size="sm" icon={<CheckCircle2 className="w-3 h-3" />}>منعقد و نهایی شده</Badge>;
      case 'waiting_for_final_approval':
        return <Badge variant="orange" size="sm" icon={<Clock className="w-3 h-3" />}>آماده امضای نهایی</Badge>;
      case 'waiting_for_second_party':
        return <Badge variant="info" size="sm" icon={<UserPlus className="w-3 h-3" />}>در انتظار طرف دوم</Badge>;
      case 'under_administrator_review':
        return <Badge variant="warning" size="sm" icon={<Clock className="w-3 h-3" />}>درحال بررسی کارشناس</Badge>;
      case 'waiting_for_identity_verification':
        return <Badge variant="warning" size="sm" icon={<AlertCircle className="w-3 h-3" />}>نیازمند احراز هویت</Badge>;
      default:
        return <Badge variant="neutral" size="sm">پیش‌نویس اولیه</Badge>;
    }
  };

  return (
    <div className="space-y-6 text-right max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-heading font-black text-[#F7F4F1]">
            مدیریت کلیه قراردادهای کاری
          </h1>
          <p className="text-xs text-[#AAA19A] mt-1">
            مشاهده، پیگیری وضعیت، ارسال دعوتنامه و دانلود نسخه‌های قانونی قراردادها
          </p>
        </div>

        <Button
          size="md"
          variant="primary"
          onClick={onCreateNewContract}
          icon={<PlusCircle className="w-4 h-4" />}
          className="shadow-glow"
        >
          تنظیم قرارداد جدید
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجو با عنوان پروژه، شماره قرارداد یا نام کارفرما..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#171513] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
          />
        </div>

        <div className="flex items-center gap-1.5 bg-[#171513] p-1 rounded-xl border border-white/10 text-xs w-full sm:w-auto overflow-x-auto no-scrollbar">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'all' ? 'bg-[#FF784D] text-[#100F0E] font-bold' : 'text-[#AAA19A]'
            }`}
          >
            همه ({toPersianDigits(contracts.length)})
          </button>
          <button
            onClick={() => setStatusFilter('in_progress')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'in_progress' ? 'bg-[#FF784D] text-[#100F0E] font-bold' : 'text-[#AAA19A]'
            }`}
          >
            در جریان
          </button>
          <button
            onClick={() => setStatusFilter('awaiting_approval')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'awaiting_approval' ? 'bg-[#FF784D] text-[#100F0E] font-bold' : 'text-[#AAA19A]'
            }`}
          >
            در انتظار امضا
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors cursor-pointer ${
              statusFilter === 'completed' ? 'bg-[#FF784D] text-[#100F0E] font-bold' : 'text-[#AAA19A]'
            }`}
          >
            تکمیل شده
          </button>
        </div>
      </div>

      {/* Contracts List */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="bg-[#171513] border border-white/10 rounded-2xl p-12 text-center space-y-3">
            <FileText className="w-12 h-12 text-[#77706A] mx-auto" />
            <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
              قراردادی با این مشخصات یافت نشد
            </h3>
            <p className="text-xs text-[#AAA19A]">
              می‌توانید فیلتر جستجو را تغییر دهید یا قرارداد جدیدی ایجاد فرمایید.
            </p>
            <Button
              size="sm"
              variant="primary"
              onClick={onCreateNewContract}
              icon={<PlusCircle className="w-4 h-4" />}
              className="mt-2"
            >
              ساخت قرارداد جدید
            </Button>
          </div>
        ) : (
          filtered.map((contract) => (
            <div
              key={contract.id}
              onClick={() => onOpenContractDetail(contract.id)}
              className="bg-[#171513] hover:bg-[#201C19] border border-white/10 hover:border-[#FF784D]/40 rounded-2xl p-5 transition-all duration-200 cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm hover:shadow-glow"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#FF784D]">
                    {contract.reference_no}
                  </span>
                  <span>•</span>
                  <span className="text-xs text-[#AAA19A]">{contract.template_title}</span>
                  <span>•</span>
                  <span className="text-[11px] text-[#77706A] font-mono">{formatJalaliDate(contract.created_at)}</span>
                </div>

                <h3 className="font-heading font-bold text-base text-[#F7F4F1] truncate">
                  {contract.title}
                </h3>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[#AAA19A]">
                  <span>طرف اول: <strong className="text-[#F7F4F1]">{contract.parties.first_party.name}</strong></span>
                  <span>•</span>
                  <span>طرف دوم: <strong className="text-[#F7F4F1]">{contract.parties.second_party.name}</strong></span>
                  <span>•</span>
                  <span>مبلغ: <strong className="text-[#35B982] font-mono">{formatPriceTomans(contract.financial.total_amount)}</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end md:self-center shrink-0">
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
                  مشاهده جزئیات
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
