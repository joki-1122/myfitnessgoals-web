'use client';

import React from 'react';

import {
  AlertTriangle,
  TrendingDown,
  Zap,
  Activity,
  Target,
  Heart,
  Award,
  Flame,
  TrendingUp,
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
  milestone: TrendingUp,
  positive_momentum: TrendingUp,
  consistency_drop: TrendingDown,
  progression_plateau: Target,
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

const signalDescMap: Record<SignalType, string> = {
  overtraining: 'signal_overtraining_desc',
  load_spike: 'signal_overtraining_desc',
  undertraining: 'signal_undertraining_desc',
  inconsistent: 'signal_inconsistent_desc',
  high_intensity: 'signal_high_intensity_desc',
  intensity_drift: 'signal_high_intensity_desc',
  plateauing: 'signal_plateauing_desc',
  low_adherence: 'signal_low_adherence_desc',
  recovery_concern: 'signal_recovery_concern_desc',
  milestone: 'signal_milestone_desc',
  positive_momentum: 'signal_milestone_desc',
  consistency_drop: 'signal_consistency_drop_desc',
  progression_plateau: 'signal_progression_plateau_desc',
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
  isPersonalView?: boolean;
}

export function SignalCards({ signals, isLoading, t, isPersonalView = false }: SignalCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-0">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-lg" />
        ))}
      </div>
    );
  }

  const visibleSignals = signals.slice(0, 3);

  if (visibleSignals.length === 0) {
    return (
      <div className="mb-0 px-4 py-3 rounded-lg bg-success/5 border border-success/20 text-center">
        <p className="text-sm text-success font-medium">{t('no_signals')}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{t('keep_going')}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-0">
      {visibleSignals.map((signal, index) => {
        const Icon = signalIconMap[signal.type] ?? Activity;
        const colors = signalColorMap[signal.severity] ?? signalColorMap.low;
        const labelKey = signalTranslationMap[signal.type];
        const descKey = signalDescMap[signal.type];
        const label = labelKey ? t(labelKey) : signal.type;
        const description = descKey ? t(descKey) : null;

        return (
          <div key={index} className={`rounded-lg border ${colors.border} ${colors.bg} p-4`}>
            <div className="flex items-center gap-2 mb-2">
              <Icon className={`w-4 h-4 shrink-0 ${colors.icon}`} />
              <span className="text-xs font-medium text-foreground">{label}</span>
            </div>
            {description && (
              <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
            )}
            {signal.message && !isPersonalView && (
              <p className="text-[11px] text-muted-foreground/60 mt-1.5 line-clamp-1">
                {signal.message}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
