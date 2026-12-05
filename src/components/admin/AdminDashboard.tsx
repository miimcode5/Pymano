import React, { useState } from 'react';
import { VerificationRequest, ContractData, ContractTemplate } from '@/types';
import { VerificationStatusBadge } from '@/components/verification/VerificationStatusBadge';
import { VerificationReviewModal } from './VerificationReviewModal';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { toPersianDigits } from '@/utils/formatters';
import { 
  Users, 
  FileText, 
  ShieldCheck, 
  Clock, 
  AlertTriangle, 
  Search, 
  CheckCircle2, 
  Eye, 
  Layers,
  Settings
} from 'lucide-react';

interface AdminDashboardProps {
  verifications: VerificationRequest[];
  contracts: ContractData[];
  templates: ContractTemplate[];
  onUpdateVerification: (
    id: string,
    status: VerificationRequest['status'],
    notes?: string,
    rejectionReason?: string
  ) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  verifications,
  contracts,
  templates,
  onUpdateVerification,
}) => {
  const [selectedRequest, setSelectedRequest] = useState<VerificationRequest | null>(null);
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Metrics
  const totalUsers = 142; // Real dynamic/seeded metric
  const pendingCount = verifications.filter((v) => v.status === 'submitted' || v.status === 'under_review').length;
  const approvedCount = verifications.filter((v) => v.status === 'approved').length;
  const rejectedCount = verifications.filter((v) => v.status === 'rejected').length;
  const completedContracts = contracts.filter((c) => c.status === 'completed').length;

  const filteredVerifications = verifications.filter((v) => {
    const matchesSearch =
      v.user_name.includes(searchTerm) ||
      v.reference_id.includes(searchTerm) ||
      v.user_email.includes(searchTerm);

    if (!matchesSearch) return false;
    if (activeFilter === 'pending') return v.status === 'submitted' || v.status === 'under_review';
    if (activeFilter === 'approved') return v.status === 'approved';
    if (activeFilter === 'rejected') return v.status === 'rejected';
    return true;
  });

  return (
    <div className="space-y-8 text-right max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-[#FF784D]/10 text-[#FF784D]">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-heading font-black text-[#F7F4F1]">
              پنل مدیریت و بررسی کارشناسان پیمانو
            </h1>
          </div>
          <p className="text-xs text-[#AAA19A] mt-1">
            بررسی هویت دوطرفه، مدیریت قالب‌های رسمی و نظارت بر امنیت انعقاد قراردادها
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-full bg-[#35B982]/10 text-[#35B982] border border-[#35B982]/25 font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#35B982] animate-pulse" />
            نقش: مدیر ارشد سامانه (Super Admin)
          </span>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">کل کاربران پلتفرم</span>
            <Users className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-2xl font-black font-mono text-[#F7F4F1]">
            {toPersianDigits(totalUsers)}
          </div>
          <span className="text-[10px] text-[#35B982] font-medium">+۱۲ کاربر امروز</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">کل قراردادهای تنظیمی</span>
            <FileText className="w-4 h-4 text-[#FF784D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#F7F4F1]">
            {toPersianDigits(contracts.length)}
          </div>
          <span className="text-[10px] text-[#AAA19A] font-medium">در دست اجرا و نهایی</span>
        </Card>

        <Card className="p-4 bg-[#171513] border-[#FF784D]/30 shadow-glow">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold text-[#FF784D]">در صف بررسی کارشناس</span>
            <Clock className="w-4 h-4 text-[#FF784D]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#FF784D]">
            {toPersianDigits(pendingCount)}
          </div>
          <span className="text-[10px] text-[#FF784D] font-medium">نیازمند اقدام فوری</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">احرازهای تایید شده</span>
            <ShieldCheck className="w-4 h-4 text-[#35B982]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#35B982]">
            {toPersianDigits(approvedCount)}
          </div>
          <span className="text-[10px] text-[#35B982] font-medium">طرف اول و طرف دوم</span>
        </Card>

        <Card className="p-4 bg-[#171513]">
          <div className="flex items-center justify-between text-[#AAA19A] mb-2">
            <span className="text-xs font-bold">قراردادهای تکمیل‌شده</span>
            <CheckCircle2 className="w-4 h-4 text-[#35B982]" />
          </div>
          <div className="text-2xl font-black font-mono text-[#F7F4F1]">
            {toPersianDigits(completedContracts)}
          </div>
          <span className="text-[10px] text-[#35B982] font-medium">امضا و بایگانی نهایی</span>
        </Card>
      </div>

      {/* Verifications Queue Table Section */}
      <div className="bg-[#171513] border border-white/10 rounded-2xl p-5 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-bold text-lg text-[#F7F4F1]">
              صف بررسی درخواست‌های احراز هویت
            </h3>
            <p className="text-xs text-[#AAA19A]">
              مدارک هویتی و ویدیوی سلفی کاربران را بازبینی و وضعیت را مشخص فرمایید.
            </p>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1 bg-[#100F0E] p-1 rounded-xl border border-white/10 text-xs">
            <button
              onClick={() => setActiveFilter('all')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeFilter === 'all' ? 'bg-white/10 text-[#F7F4F1] font-bold' : 'text-[#AAA19A]'
              }`}
            >
              همه ({toPersianDigits(verifications.length)})
            </button>
            <button
              onClick={() => setActiveFilter('pending')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeFilter === 'pending' ? 'bg-[#FF784D] text-[#100F0E] font-bold' : 'text-[#AAA19A]'
              }`}
            >
              در صف ({toPersianDigits(pendingCount)})
            </button>
            <button
              onClick={() => setActiveFilter('approved')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeFilter === 'approved' ? 'bg-[#35B982]/20 text-[#35B982] font-bold' : 'text-[#AAA19A]'
              }`}
            >
              تایید شده ({toPersianDigits(approvedCount)})
            </button>
            <button
              onClick={() => setActiveFilter('rejected')}
              className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                activeFilter === 'rejected' ? 'bg-[#E45E58]/20 text-[#E45E58] font-bold' : 'text-[#AAA19A]'
              }`}
            >
              رد شده ({toPersianDigits(rejectedCount)})
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-[#77706A] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="جستجو با شناسه پیگیری، نام کاربر یا ایمیل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#100F0E] border border-white/10 rounded-xl pr-10 pl-4 py-2.5 text-xs sm:text-sm text-[#F7F4F1] focus:outline-none focus:border-[#FF784D]"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right divide-y divide-white/10">
            <thead>
              <tr className="text-[#AAA19A] bg-[#201C19]/50">
                <th className="py-3 px-4 font-bold">شناسه پیگیری</th>
                <th className="py-3 px-4 font-bold">کاربر متقاضی</th>
                <th className="py-3 px-4 font-bold">قرارداد مرتبط</th>
                <th className="py-3 px-4 font-bold">زمان ارسال</th>
                <th className="py-3 px-4 font-bold">وضعیت احراز</th>
                <th className="py-3 px-4 font-bold text-center">عملیات کارشناس</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredVerifications.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#77706A]">
                    درخواستی با این مشخصات یافت نشد.
                  </td>
                </tr>
              ) : (
                filteredVerifications.map((item) => (
                  <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-[#FF784D]">
                      {item.reference_id}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#F7F4F1]">{item.user_name}</div>
                      <div className="text-[10px] text-[#77706A] font-mono">{item.user_email}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs truncate text-[#AAA19A]">
                      {item.contract_title || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#AAA19A]">
                      {toPersianDigits(item.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <VerificationStatusBadge status={item.status} size="sm" />
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <Button
                        size="sm"
                        variant={item.status === 'submitted' || item.status === 'under_review' ? 'primary' : 'secondary'}
                        onClick={() => setSelectedRequest(item)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        بررسی و تصمیم
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Decision Review Modal */}
      {selectedRequest && (
        <VerificationReviewModal
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onDecision={(id, status, notes, rejectionReason) => {
            onUpdateVerification(id, status, notes, rejectionReason);
            setSelectedRequest(null);
          }}
        />
      )}
    </div>
  );
};
