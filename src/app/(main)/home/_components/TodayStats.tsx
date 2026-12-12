'use client';

import React from 'react';
import { Dumbbell, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface TodayStatsProps {
  workoutsToday: number;
  clientsActiveToday: number;
  isLoading: boolean;
  t: (key: string, values?: Record<string, number>) => string;
}

export function TodayStats({ workoutsToday, clientsActiveToday, isLoading, t }: TodayStatsProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-3 mb-6">
        <Skeleton className="h-9 w-40 rounded-lg" />
        <Skeleton className="h-9 w-40 rounded-lg" />
      </div>
    );
  }

  const items = [
    {
      icon: Dumbbell,
      value: workoutsToday,
      label: t('workouts_today_label', { count: workoutsToday }),
      active: workoutsToday > 0,
      dotColor: 'bg-primary',
    },
    {
      icon: Users,
      value: clientsActiveToday,
      label: t('clients_active_today', { count: clientsActiveToday }),
      active: clientsActiveToday > 0,
      dotColor: 'bg-success',
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      {items.map((item) => (
        <div
          key={item.label}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full ${
            item.active ? 'bg-secondary/60' : 'bg-secondary/60'
          }`}
        >
          <item.icon
            className={`w-3.5 h-3.5 ${item.active ? 'text-foreground' : 'text-muted-foreground'}`}
          />
          {item.active && (
            <span className={`w-1.5 h-1.5 rounded-full ${item.dotColor}`} aria-hidden="true" />
          )}
          <span
            className={`text-[13px] font-medium tabular-nums ${
              item.active ? 'text-foreground' : 'text-muted-foreground'
            }`}
          >
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
