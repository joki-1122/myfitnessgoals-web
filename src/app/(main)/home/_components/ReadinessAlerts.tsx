'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { ReadinessAlert } from '@/models/dashboard';

const factorTranslationMap: Record<string, string> = {
  sleep_quality: 'factor_sleep',
  soreness_level: 'factor_soreness',
  stress_level: 'factor_stress',
  energy_level: 'factor_energy',
};

function getScoreColor(score: number): string {
  if (score < 2.5) return 'text-error';
  if (score < 3.5) return 'text-warning';
  return 'text-success';
}

function getScoreBg(score: number): string {
  if (score < 2.5) return 'bg-error/10';
  if (score < 3.5) return 'bg-warning/10';
  return 'bg-success/10';
}

function getRelativeTime(
  dateString: string,
  t: (key: string, values?: Record<string, number>) => string,
): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffHours < 1) return t('time_now');
  if (diffHours < 24) return t('time_hours_ago', { count: diffHours });
  return t('time_days_ago', { count: diffDays });
}

interface ReadinessAlertsProps {
  alerts: ReadinessAlert[];
  t: (key: string, values?: Record<string, number>) => string;
}

export function ReadinessAlerts({ alerts, t }: ReadinessAlertsProps) {
  if (alerts.length === 0) return null;

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6">
      <h3 className="text-[15px] font-medium text-foreground">{t('readiness_alerts')}</h3>
      <p className="text-sm text-muted-foreground mt-0.5 mb-4">{t('readiness_alerts_desc')}</p>
      <div className="space-y-3">
        {alerts.map((alert) => (
          <Link key={alert.client_id} href={`/trainer/${alert.client_id}`}>
            <div className="group flex items-center gap-3 p-3 -mx-1 rounded-lg hover:bg-secondary/40 transition-colors cursor-pointer">
              <div
                className={`w-10 h-10 rounded-full ${getScoreBg(alert.avg_score)} flex items-center justify-center shrink-0`}
              >
                <span
                  className={`text-sm font-normal tabular-nums ${getScoreColor(alert.avg_score)}`}
                >
                  {alert.avg_score.toFixed(1)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-normal text-foreground">{alert.client_name}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  {alert.low_factors.map((factor) => (
                    <span
                      key={factor}
                      className="text-xs px-1.5 py-0.5 rounded bg-error/10 text-error font-medium"
                    >
                      {t(factorTranslationMap[factor] ?? factor)}
                    </span>
                  ))}
                  <span className="text-xs text-muted-foreground">
                    {getRelativeTime(alert.recorded_at, t)}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
