import React, { useState } from 'react';
import { ContractData, UserProfile } from '@/types';
import { ContractDocumentView } from '@/components/contract/ContractDocumentView';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { ExportService } from '@/services/exportService';
import { generateContractHash } from '@/utils/crypto';
import { toPersianDigits, formatPriceTomans, formatJalaliDate } from '@/utils/formatters';
import confetti from 'canvas-confetti';
import { 
  ArrowRight, 
  Download, 
  Printer, 
  Share2, 
  Copy, 
  CheckCircle2, 
  Clock, 
  ShieldCheck, 
  Lock, 
  AlertCircle,
  FileCheck
} from 'lucide-react';

interface ContractDetailProps {
  contract: ContractData;
  currentUser: UserProfile;
  onBack: () => void;
  onUpdateContract: (updated: ContractData) => void;
  onNavigateToVerification: () => void;
}

export const ContractDetailPage: React.FC<ContractDetailProps> = ({
  contract,
  currentUser,
  onBack,
  onUpdateContract,
  onNavigateToVerification,
}) => {
  const [copied, setCopied] = useState(false);
  const [agreementChecked, setAgreementChecked] = useState(false);
  const [isSigning, setIsSigning] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);

  // Generate invitation link URL
  const inviteUrl = `${window.location.origin}${window.location.pathname}#/invite/${contract.invitation_token || 'pmn_invite_demo'}`;

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleElectronicSign = async () => {
    if (!agreementChecked) return;
    setIsSigning(true);

    try {
      const docHash = await generateContractHash(contract);
      const signatureHash = await generateContractHash({
        contractId: contract.id,
        signerId: currentUser.id,
        timestamp: new Date().toISOString(),
      });

      const updatedContract: ContractData = {
        ...contract,
        status: 'completed',
        document_hash: docHash,
        version: contract.version,
        parties: {
          ...contract.parties,
          first_party: {
            ...contract.parties.first_party,
            has_signed: true,
            signed_at: new Date().toLocaleDateString('fa-IR'),
          },
          second_party: {
            ...contract.parties.second_party,
            has_signed: true,
            signed_at: new Date().toLocaleDateString('fa-IR'),
          },
        },
        first_party_signature: {
          signer_id: currentUser.id,
          signer_name: contract.parties.first_party.name,
          party_role: 'party_one',
          signature_hash: signatureHash,
          consent_statement: 'اینجانب با آگاهی کامل از شرایط و بندهای قانونی، این قرارداد را تایید و امضا نمودم.',
          signed_at: new Date().toLocaleDateString('fa-IR'),
          document_hash: docHash,
        },
      };

      onUpdateContract(updatedContract);

      // Trigger Confetti Celebration!
      try {
        confetti({
          particleCount: 120,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#FF784D', '#FFA06D', '#35B982', '#FFFFFF'],
        });
      } catch (e) {
        // ignore if not loaded
      }
    } catch (e) {
      console.error('Failed to sign contract', e);
    } finally {
      setIsSigning(false);
    }
  };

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
    <div className="space-y-8 max-w-4xl mx-auto text-right">
      {/* Top Header Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={onBack} icon={<ArrowRight className="w-4 h-4" />}>
            بازگشت
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-[#FF784D]">
                {contract.reference_no}
              </span>
              <span>•</span>
              <span className="text-xs text-[#AAA19A]">{contract.template_title}</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-black text-[#F7F4F1] mt-0.5">
              {contract.title}
            </h1>
          </div>
        </div>

        {/* Download Actions */}
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleDownloadDocx}
            isLoading={isExportingDocx}
            icon={<Download className="w-3.5 h-3.5" />}
          >
            دانلود Word
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={handlePrint}
            icon={<Printer className="w-3.5 h-3.5" />}
          >
            پرینت / PDF
          </Button>
        </div>
      </div>

      {/* Contract Lifecycle Banner depending on status */}
      {contract.status === 'waiting_for_second_party' && (
        <div className="bg-[#201C19] border-2 border-[#FF784D]/40 rounded-2xl p-6 space-y-4 shadow-glow">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#FF784D]/20 text-[#FF784D] shrink-0">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
                احراز هویت شما تایید شد؛ اکنون طرف دوم را دعوت کنید
              </h3>
              <p className="text-xs text-[#AAA19A] mt-1 leading-relaxed">
                لینک یکبارمصرف و رمزنگاری‌شده زیر را برای کارفرما ({contract.parties.second_party.name}) بفرستید تا او نیز هویت خود را اعتبارسنجی کند.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2 pt-2">
            <div className="w-full bg-[#100F0E] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-[#AAA19A] font-mono select-all truncate text-left dir-ltr">
              {inviteUrl}
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={handleCopyInvite}
              icon={copied ? <CheckCircle2 className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              className="w-full sm:w-auto whitespace-nowrap"
            >
              {copied ? 'کپی شد!' : 'کپی لینک دعوت'}
            </Button>
          </div>
        </div>
      )}

      {contract.status === 'waiting_for_final_approval' && (
        <div className="bg-gradient-to-l from-[#35B982]/15 via-[#201C19] to-[#171513] border border-[#35B982]/40 rounded-2xl p-6 space-y-5 shadow-glow">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-[#35B982]/20 text-[#35B982] shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-base text-[#F7F4F1]">
                هویت هر دو طرف احراز شد؛ آماده امضا و نهایی‌سازی الکترونیک
              </h3>
              <p className="text-xs text-[#AAA19A] mt-1 leading-relaxed">
                طرف اول و طرف دوم با موفقیت تایید شده‌اند. با تایید و امضای الکترونیک، هش تغییرناپذیر SHA-256 روی سند اعمال شده و قرارداد منعقد می‌گردد.
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-2 border-t border-white/10">
            <label className="flex items-start gap-3 p-3.5 rounded-xl bg-[#100F0E] border border-white/10 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreementChecked}
                onChange={(e) => setAgreementChecked(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-[#35B982] accent-[#35B982] cursor-pointer"
              />
              <span className="text-xs text-[#F7F4F1] leading-relaxed">
                اینجانب تمامی ۱۰ ماده حقوقی و شرایط پروژه را مطالعه نموده و با آگاهی کامل از تبعات قانونی، موافقت قطعی خود را با انعقاد این سند اعلام می‌نمایم.
              </span>
            </label>

            <div className="flex justify-end">
              <Button
                variant="primary"
                size="lg"
                disabled={!agreementChecked || isSigning}
                isLoading={isSigning}
                onClick={handleElectronicSign}
                icon={<Lock className="w-4 h-4" />}
                className="shadow-glow"
              >
                تایید و امضای رسمی قرارداد
              </Button>
            </div>
          </div>
        </div>
      )}

      {contract.status === 'completed' && (
        <div className="p-4 rounded-2xl bg-[#35B982]/10 border border-[#35B982]/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-[#35B982]">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span className="text-xs font-bold">
              این قرارداد توسط هر دو طرف به طور رسمی امضا شده و تغییرناپذیر می‌باشد.
            </span>
          </div>
          <span className="text-[11px] font-mono text-gray-400">
            SHA-256 LOCKED
          </span>
        </div>
      )}

      {/* Contract Paper View */}
      <ContractDocumentView contract={contract} id="peymano-contract-paper" />
    </div>
  );
};
