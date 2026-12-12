'use client';

import React from 'react';
import Link from 'next/link';
import {
  Users,
  ListOrdered,
  Target,
  Activity,
  Dumbbell,
  TrendingUp,
  TrendingDown,
  type LucideIcon,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DashboardResponse, PerformancePeriod } from '@/models/dashboard';

interface KpiCardProps {
  title: string;
  value: number;
  icon: LucideIcon;
  href: string;
  change: number;
  isLoading: boolean;
  alert?: boolean;
  iconBg: string;
  iconColor: string;
  periodLabel: string;
}

function KpiCard({
  title,
  value,
  icon: Icon,
  href,
  change,
  isLoading,
  alert,
  iconBg,
  iconColor,
  periodLabel,
}: KpiCardProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border/60 p-5">
        <div className="flex items-center gap-3 mb-2">
          <Skeleton className="w-8 h-8 rounded-lg" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="h-7 w-12" />
      </div>
    );
  }

  const hasChange = change !== 0;
  const isPositive = change > 0;

  return (
    <Link href={href} aria-label={`${title}: ${value}`}>
      <div className="group rounded-xl bg-card border border-border/60 p-5 cursor-pointer hover:bg-secondary/40 hover:border-border focus-within:ring-2 focus-within:ring-primary/50 transition-colors duration-200 flex flex-col">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center`}>
            <Icon className={`w-4 h-4 ${iconColor}`} />
          </div>
          <span className="text-[15px] font-light text-foreground">{title}</span>
          {alert && <span className="w-2 h-2 rounded-full bg-warning animate-pulse ml-auto" />}
        </div>
        <div className="flex items-end justify-between">
          <p className="text-[22px] font-light tracking-tight tabular-nums text-foreground ml-3">
            {value}
          </p>
          {hasChange && (
            <div
              className="flex items-center gap-1 mb-1"
              title={`${isPositive ? '+' : ''}${change} ${periodLabel}`}
            >
              <span
                className={`inline-flex items-center gap-0.5 text-[13px] font-medium ${isPositive ? 'text-success' : 'text-error'}`}
              >
                {isPositive ? '+' : ''}
                {change}
              </span>
              {isPositive ? (
                <TrendingUp className="w-3 h-3 text-success" />
              ) : (
                <TrendingDown className="w-3 h-3 text-error" />
              )}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

interface KpiStripProps {
  dashboard: DashboardResponse | null;
  isLoading: boolean;
  period: PerformancePeriod;
  onPeriodChange?: (p: PerformancePeriod) => void;
  t: (key: string, values?: Record<string, number | string>) => string;
}

export function KpiStrip({ dashboard, isLoading, period, onPeriodChange, t }: KpiStripProps) {
  const periodLabel = period === 'week' ? t('vs_last_week') : t('vs_last_month');

  const pendingContracts = dashboard?.stats.pending_contracts ?? 0;

  const stats: Omit<KpiCardProps, 'isLoading' | 'periodLabel'>[] = [
    {
      title: t('total_clients'),
      value: dashboard?.stats.total_clients ?? 0,
      icon: Users,
      href: '/trainer',
      change: dashboard?.stats_comparison.clients_change ?? 0,
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('active_routines'),
      value: dashboard?.stats.active_routines ?? 0,
      icon: ListOrdered,
      href: '/routines',
      change: dashboard?.stats_comparison.routines_change ?? 0,
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('total_workouts'),
      value: dashboard?.stats.total_workouts_logged ?? 0,
      icon: Activity,
      href: '/trainer',
      change: dashboard?.stats_comparison.workouts_change ?? 0,
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
    {
      title: t('pending_contracts'),
      value: pendingContracts,
      icon: Target,
      href: '/contract',
      change: 0,
      alert: pendingContracts > 0,
      iconBg: pendingContracts > 0 ? 'bg-warning/10' : 'bg-secondary',
      iconColor: pendingContracts > 0 ? 'text-warning' : 'text-muted-foreground',
    },
    {
      title: t('exercises_created'),
      value: dashboard?.stats.exercises_created ?? 0,
      icon: Dumbbell,
      href: '/exercise',
      change: 0,
      iconBg: 'bg-secondary',
      iconColor: 'text-muted-foreground',
    },
  ];

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <p className="text-sm text-muted-foreground">{t('performance_overview')}</p>
        {onPeriodChange && (
          <div className="flex items-center bg-secondary rounded-full p-0.5">
            {(['week', 'month'] as PerformancePeriod[]).map((p) => (
              <button
                key={p}
                onClick={() => onPeriodChange(p)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  period === p
                    ? 'bg-card shadow-sm text-foreground'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {p === 'week' ? t('this_week') : t('this_month')}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {stats.map((stat) => (
          <KpiCard key={stat.title} {...stat} isLoading={isLoading} periodLabel={periodLabel} />
        ))}
      </div>
    </div>
  );
}
