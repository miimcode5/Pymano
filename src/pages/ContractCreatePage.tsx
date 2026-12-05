import React, { useState, useEffect, useRef } from 'react';
import { ContractData, ContractTemplate, UserProfile, IdentityProfile } from '@/types';
import { Stepper, StepItem } from '@/components/common/Stepper';
import { Button } from '@/components/common/Button';
import { Step1TemplateSelect } from '@/components/contract/Step1TemplateSelect';
import { Step2Parties } from '@/components/contract/Step2Parties';
import { Step3ProjectInfo } from '@/components/contract/Step3ProjectInfo';
import { Step4Financial } from '@/components/contract/Step4Financial';
import { Step5Clauses } from '@/components/contract/Step5Clauses';
import { Step6Preview } from '@/components/contract/Step6Preview';
import { generateReferenceId, generateUUID } from '@/utils/crypto';
import { ArrowLeft, ArrowRight, Save, Check } from 'lucide-react';

interface ContractCreatePageProps {
  templates: ContractTemplate[];
  currentUser: UserProfile;
  identityProfile: IdentityProfile;
  initialTemplateSlug?: string;
  onSaveContract: (contract: ContractData) => void;
  onProceedToVerification: (contract: ContractData) => void;
  onCancel: () => void;
}

const STEPS: StepItem[] = [
  { id: 1, title: 'نوع قرارداد', subtitle: 'انتخاب قالب' },
  { id: 2, title: 'مشخصات طرفین', subtitle: 'طراح و کارفرما' },
  { id: 3, title: 'اطلاعات پروژه', subtitle: 'زمان‌بندی و تحویل' },
  { id: 4, title: 'شرایط مالی', subtitle: 'مبلغ و اقساط' },
  { id: 5, title: 'پیش‌نویس و بندها', subtitle: 'ویرایش مواد حقوقی' },
  { id: 6, title: 'پیش‌نمایش و دانلود', subtitle: 'خروجی نهایی' },
];

export const ContractCreatePage: React.FC<ContractCreatePageProps> = ({
  templates,
  currentUser,
  identityProfile,
  initialTemplateSlug = 'logo-design',
  onSaveContract,
  onProceedToVerification,
  onCancel,
}) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedSlug, setSelectedSlug] = useState(initialTemplateSlug);
  const [isAutosaving, setIsAutosaving] = useState(false);
  const autosaveTimerRef = useRef<number | null>(null);

  // Initialize draft state
  const selectedTemplate = templates.find((t) => t.slug === selectedSlug) || templates[0];

  const [contractData, setContractData] = useState<ContractData>(() => {
    return {
      id: generateUUID(),
      reference_no: generateReferenceId('PMN'),
      template_slug: selectedTemplate.slug,
      template_title: selectedTemplate.title,
      title: `قرارداد ${selectedTemplate.title}`,
      status: 'draft',
      parties: {
        first_party: {
          name: identityProfile.legal_name || currentUser.full_name || 'سروش کاویانی',
          national_id: identityProfile.national_id || '0041231836',
          phone: identityProfile.phone || '09121234567',
          address: identityProfile.address || 'تهران، خیابان شریعتی',
          role_title: 'طراح / مجری',
          is_verified: identityProfile.is_verified,
          has_signed: false,
        },
        second_party: {
          name: '',
          national_id: '',
          phone: '',
          address: '',
          role_title: 'کارفرما / سفارش‌دهنده',
          is_verified: false,
          has_signed: false,
        },
      },
      project: {
        title: `پروژه ${selectedTemplate.title}`,
        scope_of_work: 'طراحی، ایده‌پردازی و پیاده‌سازی مطابق بریف توافق‌شده.',
        deliverables: [
          'فایل برداری AI (ایلوستریتور اصلی)',
          'فایل برداری SVG (مناسب وب و توسعه دیجیتال)',
          'خروجی شطرنجی PNG با کیفیت بالا و پس‌زمینه شفاف',
          'خروجی استاندارد چاپی PDF با تفکیک رنگ CMYK',
        ],
        start_date: '۱۴۰۵/۰۹/۲۰',
        delivery_days: 14,
        revision_stages: 2,
      },
      financial: {
        total_amount: 15000000,
        schedule_type: '50_50',
        schedule_description: '۵۰٪ پیش‌پرداخت و ۵۰٪ همزمان با تحویل نهایی',
        initial_payment_percent: 50,
        currency: 'تومان',
      },
      rights: {
        ip_transfer_type: 'full_after_settlement',
        portfolio_permission: 'allowed',
        dispute_resolution: 'arbitration_guild',
      },
      clauses: (selectedTemplate.default_clauses || []).map((c, i) => ({
        ...c,
        id: `cls-${Date.now()}-${i + 1}`,
      })),
      created_at: new Date().toLocaleDateString('fa-IR'),
      updated_at: new Date().toLocaleDateString('fa-IR'),
      version: 1,
    };
  });

  // When template selection changes in step 1
  const handleSelectTemplate = (slug: string) => {
    setSelectedSlug(slug);
    const tpl = templates.find((t) => t.slug === slug);
    if (!tpl) return;

    setContractData((prev) => ({
      ...prev,
      template_slug: tpl.slug,
      template_title: tpl.title,
      title: `قرارداد ${tpl.title}`,
      clauses: tpl.default_clauses.map((c, i) => ({
        ...c,
        id: `cls-${Date.now()}-${i + 1}`,
      })),
    }));
  };

  // Autosave effect (simulate background saving on data change)
  useEffect(() => {
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    setIsAutosaving(true);
    autosaveTimerRef.current = window.setTimeout(() => {
      onSaveContract(contractData);
      setIsAutosaving(false);
    }, 800);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [contractData]);

  const canProceed = () => {
    if (currentStep === 1) return Boolean(contractData.template_slug);
    if (currentStep === 2) {
      return (
        contractData.parties.first_party.name.trim() &&
        contractData.parties.second_party.name.trim() &&
        contractData.parties.second_party.phone.trim()
      );
    }
    if (currentStep === 3) return Boolean(contractData.project.title.trim());
    if (currentStep === 4) return contractData.financial.total_amount > 0;
    return true;
  };

  const handleNext = () => {
    if (currentStep < 6) {
      setCurrentStep((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto text-right">
      {/* Header Stepper Navigation */}
      <Stepper
        steps={STEPS}
        currentStep={currentStep}
        onStepClick={(step) => setCurrentStep(step)}
      />

      {/* Main Step Content */}
      <div className="min-h-[480px]">
        {currentStep === 1 && (
          <Step1TemplateSelect
            templates={templates}
            selectedSlug={selectedSlug}
            onSelect={handleSelectTemplate}
          />
        )}

        {currentStep === 2 && (
          <Step2Parties
            parties={contractData.parties}
            onChange={(parties) => setContractData({ ...contractData, parties })}
          />
        )}

        {currentStep === 3 && (
          <Step3ProjectInfo
            project={contractData.project}
            onChange={(project) => setContractData({ ...contractData, project })}
          />
        )}

        {currentStep === 4 && (
          <Step4Financial
            financial={contractData.financial}
            rights={contractData.rights}
            onFinancialChange={(financial) => setContractData({ ...contractData, financial })}
            onRightsChange={(rights) => setContractData({ ...contractData, rights })}
          />
        )}

        {currentStep === 5 && (
          <Step5Clauses
            clauses={contractData.clauses}
            onChange={(clauses) => setContractData({ ...contractData, clauses })}
          />
        )}

        {currentStep === 6 && (
          <Step6Preview
            contract={contractData}
            isAutosaving={isAutosaving}
            onProceedToVerification={() => onProceedToVerification(contractData)}
          />
        )}
      </div>

      {/* Navigation Footer Controls (matching Ghalamoom "بعدی" / "قبلی" layout) */}
      <div className="pt-6 border-t border-white/10 flex items-center justify-between gap-4">
        {currentStep > 1 ? (
          <Button
            size="md"
            variant="secondary"
            onClick={handlePrev}
            icon={<ArrowRight className="w-4 h-4" />}
          >
            قبلی
          </Button>
        ) : (
          <Button size="md" variant="tertiary" onClick={onCancel}>
            انصراف و بازگشت
          </Button>
        )}

        {currentStep < 6 ? (
          <Button
            size="md"
            variant="primary"
            onClick={handleNext}
            disabled={!canProceed()}
            icon={<ArrowLeft className="w-4 h-4" />}
            iconPosition="end"
            className="px-8 shadow-glow"
          >
            بعدی
          </Button>
        ) : null}
      </div>
    </div>
  );
};
