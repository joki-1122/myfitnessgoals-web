'use client';

import { cn } from '@/lib/utils';
import { useTranslations } from 'next-intl';

type StatusType =
  | 'pending'
  | 'active'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'withdrawn'
  | string;

interface StatusBadgeProps {
  status: StatusType;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const statusConfig: Record<string, { bg: string; text: string; ring: string }> = {
  pending: {
    bg: 'bg-warning/10',
    text: 'text-warning',
    ring: 'ring-warning/20',
  },
  active: {
    bg: 'bg-success/10',
    text: 'text-success',
    ring: 'ring-success/20',
  },
  // An accepted renewal waiting for the current contract to end ("Upcoming").
  scheduled: {
    bg: 'bg-info/10',
    text: 'text-info',
    ring: 'ring-info/20',
  },
  completed: {
    bg: 'bg-primary/10',
    text: 'text-primary',
    ring: 'ring-primary/20',
  },
  cancelled: {
    bg: 'bg-muted',
    text: 'text-muted-foreground',
    ring: 'ring-border/50',
  },
  rejected: {
    bg: 'bg-destructive/10',
    text: 'text-destructive',
    ring: 'ring-destructive/20',
  },
  // Sender took the request back — neutral, so it never reads as the recipient's rejection.
  withdrawn: {
    bg: 'bg-secondary',
    text: 'text-secondary-foreground',
    ring: 'ring-border/60',
  },
};

const sizeConfig = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-[11px]',
  lg: 'px-3 py-1.5 text-xs',
};

export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const t = useTranslations('Contract');
  const normalizedStatus = status.toLowerCase();
  const config = statusConfig[normalizedStatus] || statusConfig.pending;

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center font-medium rounded-full ring-1 ring-inset',
        config.bg,
        config.text,
        config.ring,
        sizeConfig[size],
        className,
      )}
    >
      {t(normalizedStatus)}
    </span>
  );
}
