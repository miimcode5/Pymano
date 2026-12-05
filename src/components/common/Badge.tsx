import React from 'react';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'neutral' | 'orange' | 'info';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  className?: string;
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'md',
  icon,
  className = '',
  dot = false,
}) => {
  const variantStyles = {
    success: 'bg-[#35B982]/10 text-[#35B982] border-[#35B982]/25',
    warning: 'bg-[#F2B84B]/10 text-[#F2B84B] border-[#F2B84B]/25',
    error: 'bg-[#E45E58]/10 text-[#E45E58] border-[#E45E58]/25',
    orange: 'bg-[#FF784D]/10 text-[#FF784D] border-[#FF784D]/30',
    info: 'bg-blue-500/10 text-blue-400 border-blue-500/25',
    neutral: 'bg-white/5 text-[#AAA19A] border-white/10',
  };

  const dotColors = {
    success: 'bg-[#35B982]',
    warning: 'bg-[#F2B84B]',
    error: 'bg-[#E45E58]',
    orange: 'bg-[#FF784D]',
    info: 'bg-blue-400',
    neutral: 'bg-[#AAA19A]',
  };

  const sizeStyles = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColors[variant]}`} />}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
};
