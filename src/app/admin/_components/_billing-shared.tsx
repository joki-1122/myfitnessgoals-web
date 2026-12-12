'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

// ─── Time range presets ───────────────────────────────────────────────────────

export const TIME_RANGES = [
  { label: 'All time', value: 'all', ms: null },
  { label: 'Last 24h', value: '24h', ms: 86_400_000 },
  { label: 'Last 7d', value: '7d', ms: 604_800_000 },
  { label: 'Last 30d', value: '30d', ms: 2_592_000_000 },
] as const;

export type TimeRangeValue = (typeof TIME_RANGES)[number]['value'];

// ─── Status badge ─────────────────────────────────────────────────────────────

export const STATUS_BADGE_CLASS: Record<string, string> = {
  succeeded: 'border-success/30 bg-success/10 text-success',
  failed: 'border-error/30 bg-error/10 text-error',
  pending: 'border-warning/30 bg-warning/10 text-warning',
  canceled: 'border-border bg-muted text-muted-foreground',
  refunded: 'border-border bg-muted text-muted-foreground',
};

export function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_BADGE_CLASS[status] ?? 'border-muted bg-muted text-foreground';
  return (
    <Badge variant="outline" className={`capitalize ${cls}`}>
      {status}
    </Badge>
  );
}

// ─── Formatters ───────────────────────────────────────────────────────────────

export function formatAmount(amount: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

export function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

// ─── Pagination ───────────────────────────────────────────────────────────────

export function PaginationControls({
  page,
  totalPages,
  onPageChange,
  compact = false,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
  compact?: boolean;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={`flex items-center justify-end gap-2 ${compact ? 'pt-3' : 'pt-4'}`}>
      <span className={`text-muted-foreground ${compact ? 'text-xs' : 'text-sm'}`}>
        Page {page} of {totalPages}
      </span>
      <Button
        variant="outline"
        size="icon"
        className={`rounded-full ${compact ? 'h-7 w-7' : ''}`}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className={`rounded-full ${compact ? 'h-7 w-7' : ''}`}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      </Button>
    </div>
  );
}
