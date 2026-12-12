'use client';

import React from 'react';
import {
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  Zap,
  Activity,
  Target,
  Heart,
  Award,
  Flame,
  type LucideIcon,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Signal, SignalType } from '@/models/analytics';

const signalIconMap: Record<SignalType, LucideIcon> = {
  overtraining: Flame,
  load_spike: Flame,
  undertraining: TrendingDown,
  inconsistent: Activity,
  high_intensity: Zap,
  intensity_drift: Zap,
  plateauing: Target,
  low_adherence: AlertTriangle,
  recovery_concern: Heart,
  milestone: Award,
  positive_momentum: Award,
  consistency_drop: TrendingDown,
  progression_plateau: TrendingUp,
};

const signalTranslationMap: Record<SignalType, string> = {
  overtraining: 'signal_overtraining',
  load_spike: 'signal_overtraining',
  undertraining: 'signal_undertraining',
  inconsistent: 'signal_inconsistent',
  high_intensity: 'signal_high_intensity',
  intensity_drift: 'signal_high_intensity',
  plateauing: 'signal_plateauing',
  low_adherence: 'signal_low_adherence',
  recovery_concern: 'signal_recovery_concern',
  milestone: 'signal_milestone',
  positive_momentum: 'signal_milestone',
  consistency_drop: 'signal_consistency_drop',
  progression_plateau: 'signal_progression_plateau',
};

const signalColorMap: Record<string, { bg: string; icon: string; border: string }> = {
  high: { bg: 'bg-error/5', icon: 'text-error', border: 'border-error/20' },
  medium: { bg: 'bg-warning/5', icon: 'text-warning', border: 'border-warning/20' },
  low: { bg: 'bg-info/5', icon: 'text-info', border: 'border-info/20' },
};

interface SignalCardsProps {
  signals: Signal[];
  isLoading: boolean;
  t: (key: string) => string;
}

export function SignalCards({ signals, isLoading, t }: SignalCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
    );
  }

  const visibleSignals = signals.slice(0, 3);

  if (visibleSignals.length === 0) {
    return (
      <div className="mb-6 px-4 py-3 rounded-xl bg-success/5 border border-success/20 text-center">
        <p className="text-sm text-success font-light">{t('no_signals')}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{t('keep_going')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
      {visibleSignals.map((signal, index) => {
        const Icon = signalIconMap[signal.type] ?? Activity;
        const colors = signalColorMap[signal.severity] ?? signalColorMap.low;

        return (
          <div key={index} className={`rounded-xl border ${colors.border} ${colors.bg} p-4`}>
            <div className="flex items-center gap-2 mb-1.5">
              <Icon className={`w-4 h-4 ${colors.icon}`} />
              <span className="text-xs font-medium text-foreground">
                {t(signalTranslationMap[signal.type])}
              </span>
            </div>
            <p className="text-xs text-muted-foreground line-clamp-2">{signal.message}</p>
          </div>
        );
      })}
    </div>
  );
}
