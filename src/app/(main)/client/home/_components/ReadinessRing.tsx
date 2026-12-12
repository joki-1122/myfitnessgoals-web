'use client';

import React from 'react';
import { Heart } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { ReadinessEntry } from '@/models/analytics';

interface ReadinessRingProps {
  entry: ReadinessEntry | null;
  isLoading: boolean;
  t: (key: string) => string;
}

function computeScore(entry: ReadinessEntry): number {
  // Soreness and stress are inverted (lower = better)
  const invertedSoreness = 6 - entry.soreness_level;
  const invertedStress = 6 - entry.stress_level;
  return (entry.sleep_quality + invertedSoreness + invertedStress + entry.energy_level) / 4;
}

function getScoreColor(score: number): string {
  if (score >= 3.5) return 'text-success';
  if (score >= 2.5) return 'text-warning';
  return 'text-error';
}

function getRingColor(score: number): string {
  if (score >= 3.5) return 'stroke-success';
  if (score >= 2.5) return 'stroke-warning';
  return 'stroke-error';
}

export function ReadinessRing({ entry, isLoading, t }: ReadinessRingProps) {
  if (isLoading) {
    return <Skeleton className="w-16 h-16 rounded-full" />;
  }

  if (!entry) {
    return null;
  }

  const score = computeScore(entry);
  const percentage = (score / 5) * 100;
  const circumference = 2 * Math.PI * 24;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="flex items-center gap-3">
      <div className="relative w-14 h-14">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="24" fill="none" className="stroke-secondary" strokeWidth="4" />
          <circle
            cx="28"
            cy="28"
            r="24"
            fill="none"
            className={getRingColor(score)}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center text-sm font-normal ${getScoreColor(score)}`}
        >
          {score.toFixed(1)}
        </span>
      </div>
      <div>
        <p className="text-sm font-normal text-foreground">{t('readiness_score')}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(entry.recorded_at).toLocaleDateString()}
        </p>
      </div>
    </div>
  );
}
