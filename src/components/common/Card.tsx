import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  variant?: 'default' | 'elevated' | 'interactive' | 'outline';
  className?: string;
  glow?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  className = '',
  glow = false,
  ...props
}) => {
  const variants = {
    default: 'bg-[#171513] border border-white/[0.08]',
    elevated: 'bg-[#201C19] border border-white/[0.12] shadow-card',
    interactive: 'bg-[#171513] hover:bg-[#201C19] border border-white/[0.08] hover:border-[#FF784D]/40 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-glow',
    outline: 'bg-transparent border border-white/[0.1]',
  };

  return (
    <div
      className={`rounded-2xl p-5 ${variants[variant]} ${glow ? 'shadow-glow border-[#FF784D]/30' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
