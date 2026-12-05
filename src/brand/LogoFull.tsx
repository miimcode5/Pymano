import React from 'react';
import { Logo } from './Logo';

interface LogoFullProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  variant?: 'orange' | 'white' | 'dark';
}

export const LogoFull: React.FC<LogoFullProps> = ({
  className = '',
  size = 'md',
  showSubtitle = false,
  variant = 'orange'
}) => {
  const sizeMap = {
    sm: { icon: 28, text: 'text-lg', subtext: 'text-[10px]' },
    md: { icon: 38, text: 'text-2xl', subtext: 'text-xs' },
    lg: { icon: 48, text: 'text-3xl', subtext: 'text-sm' }
  };

  const { icon, text, subtext } = sizeMap[size];

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <Logo size={icon} variant={variant} />
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span className={`font-heading font-black tracking-tight ${text} text-[#F7F4F1]`}>
            پیمانو
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FF784D]/10 text-[#FF784D] border border-[#FF784D]/20 tracking-wider font-mono">
            PEYMANO
          </span>
        </div>
        {showSubtitle && (
          <span className={`text-[#AAA19A] font-medium leading-none mt-0.5 ${subtext}`}>
            سامانه رسمی قراردادهای هوشمند
          </span>
        )}
      </div>
    </div>
  );
};
