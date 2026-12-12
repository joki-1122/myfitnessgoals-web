'use client';

import { type LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconClassName?: string;
  isLoading: boolean;
}

export function StatCard({ title, value, icon: Icon, isLoading }: StatCardProps) {
  return (
    <div className="rounded-xl border border-border/60 bg-card p-5 transition-colors hover:bg-secondary/40 hover:border-border">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4 text-muted-foreground" />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground truncate">{title}</p>
          {isLoading ? (
            <Skeleton className="h-6 w-12 mt-0.5" />
          ) : (
            <p className="text-[22px] font-normal tracking-tight text-foreground tabular-nums">
              {typeof value === 'number' && isNaN(value) ? '--' : value}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
