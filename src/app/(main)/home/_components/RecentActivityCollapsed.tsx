'use client';

import React from 'react';
import Link from 'next/link';
import {
  ListOrdered,
  UserPlus,
  UserMinus,
  FileText,
  Target,
  Activity,
  Dumbbell,
  ChevronRight,
  type LucideIcon,
} from 'lucide-react';
import { ActivityType, RecentActivity } from '@/models/dashboard';

const activityIconMap: Record<ActivityType, LucideIcon> = {
  routine_created: ListOrdered,
  routine_assigned: ListOrdered,
  client_joined: UserPlus,
  client_left: UserMinus,
  contract_received: FileText,
  contract_accepted: Target,
  contract_rejected: FileText,
  workout_completed: Activity,
  exercise_created: Dumbbell,
};

const activityTranslationMap: Record<ActivityType, string> = {
  routine_created: 'activity_routine_created',
  routine_assigned: 'activity_routine_assigned',
  client_joined: 'activity_client_joined',
  client_left: 'activity_client_left',
  contract_received: 'activity_contract_received',
  contract_accepted: 'activity_contract_accepted',
  contract_rejected: 'activity_contract_rejected',
  workout_completed: 'activity_workout_completed',
  exercise_created: 'activity_exercise_created',
};

const activityHrefMap: Record<ActivityType, string> = {
  routine_created: '/routines',
  routine_assigned: '/routines',
  client_joined: '/trainer',
  client_left: '/trainer',
  contract_received: '/contract',
  contract_accepted: '/contract',
  contract_rejected: '/contract',
  workout_completed: '/trainer',
  exercise_created: '/exercise',
};

interface RecentActivityCollapsedProps {
  activities: RecentActivity[];
  t: (key: string) => string;
  getRelativeTime: (dateString: string) => string;
}

export function RecentActivityCollapsed({
  activities,
  t,
  getRelativeTime,
}: RecentActivityCollapsedProps) {
  if (activities.length === 0) {
    return (
      <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
        <div className="px-6 pt-6 pb-4">
          <h3 className="text-[15px] font-medium text-foreground">{t('recent_activity')}</h3>
          <p className="text-sm text-muted-foreground mt-0.5">{t('recent_activity_desc')}</p>
        </div>
        <div className="mx-6 mb-6 flex flex-col items-center justify-center py-10 rounded-lg border border-dashed border-border/60">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
            <Activity className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{t('no_recent_activity')}</p>
          <p className="text-xs text-muted-foreground">{t('no_recent_activity_desc')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
      <div className="px-6 pt-6 pb-4">
        <h3 className="text-[15px] font-medium text-foreground">{t('recent_activity')}</h3>
        <p className="text-sm text-muted-foreground mt-0.5">{t('recent_activity_desc')}</p>
      </div>
      <div className="divide-y divide-border/40 max-h-[240px] overflow-y-auto scrollbar-thin border-t border-border/40">
        {activities.slice(0, 10).map((activity) => {
          const Icon = activityIconMap[activity.type] ?? Activity;
          const href = activityHrefMap[activity.type];

          return (
            <Link key={activity.id} href={href}>
              <div className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/40 transition-colors cursor-pointer group">
                <div className="w-7 h-7 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground truncate">
                    <span className="font-normal">
                      {t(activityTranslationMap[activity.type] ?? 'recent_activity')}
                    </span>
                    <span className="text-muted-foreground"> &middot; {activity.actor_name}</span>
                  </p>
                  {activity.description && (
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {activity.description}
                    </p>
                  )}
                </div>
                <span className="text-xs text-muted-foreground shrink-0 tabular-nums">
                  {getRelativeTime(activity.created_at)}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/0 group-hover:text-muted-foreground transition-colors shrink-0" />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
