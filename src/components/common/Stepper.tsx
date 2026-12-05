import React from 'react';
import { Check } from 'lucide-react';
import { toPersianDigits } from '@/utils/formatters';

export interface StepItem {
  id: number;
  title: string;
  subtitle?: string;
}

interface StepperProps {
  steps: StepItem[];
  currentStep: number;
  onStepClick?: (step: number) => void;
  className?: string;
}

export const Stepper: React.FC<StepperProps> = ({
  steps,
  currentStep,
  onStepClick,
  className = '',
}) => {
  return (
    <div className={`w-full bg-[#171513] border border-white/[0.08] rounded-2xl p-2.5 sm:p-3 ${className}`}>
      <div className="flex items-center justify-between gap-1 sm:gap-2 overflow-x-auto no-scrollbar">
        {steps.map((step, idx) => {
          const isCompleted = currentStep > step.id;
          const isCurrent = currentStep === step.id;
          const isPending = currentStep < step.id;

          return (
            <React.Fragment key={step.id}>
              <button
                type="button"
                onClick={() => onStepClick && isCompleted && onStepClick(step.id)}
                disabled={!onStepClick || isPending}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-all duration-200 shrink-0 text-right ${
                  isCurrent
                    ? 'bg-[#FF784D] text-[#100F0E] font-bold shadow-glow'
                    : isCompleted
                    ? 'bg-white/5 text-[#F7F4F1] hover:bg-white/10 cursor-pointer'
                    : 'text-[#77706A] cursor-not-allowed opacity-60'
                }`}
              >
                <div
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold transition-all shrink-0 ${
                    isCurrent
                      ? 'bg-black/20 text-[#100F0E]'
                      : isCompleted
                      ? 'bg-[#35B982]/20 text-[#35B982]'
                      : 'bg-white/5 text-[#77706A]'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : toPersianDigits(step.id)}
                </div>
                <div className="flex flex-col">
                  <span className="text-xs sm:text-sm leading-none whitespace-nowrap">{step.title}</span>
                  {step.subtitle && (
                    <span
                      className={`text-[10px] mt-0.5 leading-none hidden md:inline ${
                        isCurrent ? 'text-black/70' : 'text-[#AAA19A]'
                      }`}
                    >
                      {step.subtitle}
                    </span>
                  )}
                </div>
              </button>

              {idx < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 min-w-3 sm:min-w-6 transition-colors duration-200 ${
                    currentStep > step.id ? 'bg-[#FF784D]' : 'bg-white/10'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
