import React from 'react';
import { Badge, BadgeVariant } from '@/components/common/Badge';
import { VerificationRequest } from '@/types';
import { ShieldCheck, Clock, AlertCircle, RefreshCw, XCircle } from 'lucide-react';

interface VerificationStatusBadgeProps {
  status: VerificationRequest['status'];
  size?: 'sm' | 'md';
}

export const VerificationStatusBadge: React.FC<VerificationStatusBadgeProps> = ({
  status,
  size = 'md',
}) => {
  const statusConfig: Record<
    VerificationRequest['status'],
    { label: string; variant: BadgeVariant; icon: React.ReactNode }
  > = {
    not_started: {
      label: 'احراز هویت انجام نشده',
      variant: 'neutral',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    submitted: {
      label: 'ارسال شده — در صف بررسی',
      variant: 'warning',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    under_review: {
      label: 'درحال بررسی توسط کارشناس',
      variant: 'orange',
      icon: <Clock className="w-3.5 h-3.5" />,
    },
    approved: {
      label: 'احراز هویت تایید شده',
      variant: 'success',
      icon: <ShieldCheck className="w-3.5 h-3.5" />,
    },
    rejected: {
      label: 'رد شده توسط کارشناس',
      variant: 'error',
      icon: <XCircle className="w-3.5 h-3.5" />,
    },
    resubmission_required: {
      label: 'نیاز به ارسال مجدد مدارک',
      variant: 'warning',
      icon: <RefreshCw className="w-3.5 h-3.5" />,
    },
  };

  const current = statusConfig[status] || statusConfig.not_started;

  return (
    <Badge variant={current.variant} size={size} icon={current.icon}>
      {current.label}
    </Badge>
  );
};
