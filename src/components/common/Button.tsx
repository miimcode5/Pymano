import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'start' | 'end';
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  icon,
  iconPosition = 'start',
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-xl transition-all duration-200 select-none active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 cursor-pointer';

  const variants = {
    primary: 'bg-[#FF784D] hover:bg-[#FF8861] text-[#100F0E] font-semibold shadow-glow hover:shadow-glowLg border border-[#FF916B]/30',
    secondary: 'bg-[#201C19] hover:bg-[#28221E] text-[#F7F4F1] border border-white/10 hover:border-white/20 shadow-sm',
    outline: 'bg-transparent hover:bg-white/5 text-[#F7F4F1] border border-white/15 hover:border-white/25',
    tertiary: 'bg-transparent hover:bg-white/5 text-[#AAA19A] hover:text-[#F7F4F1]',
    destructive: 'bg-[#E45E58]/15 hover:bg-[#E45E58]/25 text-[#E45E58] border border-[#E45E58]/30',
  };

  const sizes = {
    sm: 'text-xs px-3 py-1.5 gap-1.5',
    md: 'text-sm px-4 py-2.5 gap-2',
    lg: 'text-base px-6 py-3.5 gap-2.5',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin text-current" />
      ) : (
        <>
          {icon && iconPosition === 'start' && <span className="shrink-0">{icon}</span>}
          <span>{children}</span>
          {icon && iconPosition === 'end' && <span className="shrink-0">{icon}</span>}
        </>
      )}
    </button>
  );
};
