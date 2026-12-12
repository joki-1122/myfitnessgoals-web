'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronRight, Flame, CheckCircle, AlertTriangle, XCircle, Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DashboardClient, ClientStatus, GoalPhase } from '@/models/dashboard';

const statusOrder: Record<ClientStatus, number> = {
  inactive: 0,
  needs_attention: 1,
  active: 2,
};

const statusConfig: Record<ClientStatus, { color: string; bg: string; icon: typeof CheckCircle }> =
  {
    active: { color: 'text-success', bg: 'bg-success/10', icon: CheckCircle },
    needs_attention: { color: 'text-warning', bg: 'bg-warning/10', icon: AlertTriangle },
    inactive: { color: 'text-error', bg: 'bg-error/10', icon: XCircle },
  };

const phaseTranslationMap: Record<GoalPhase, string> = {
  bulking: 'phase_bulking',
  cutting: 'phase_cutting',
  maintenance: 'phase_maintenance',
  fat_loss: 'phase_fat_loss',
  muscle_gain: 'phase_muscle_gain',
};

const phaseColorMap: Record<GoalPhase, string> = {
  bulking: 'bg-info/10 text-info',
  cutting: 'bg-error/10 text-error',
  maintenance: 'bg-secondary text-muted-foreground',
  fat_loss: 'bg-warning/10 text-warning',
  muscle_gain: 'bg-success/10 text-success',
};

function getRelativeTime(dateString: string | null): string {
  if (!dateString) return '—';
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffHours < 1) return '<1h';
  if (diffHours < 24) return `${diffHours}h`;
  if (diffDays < 7) return `${diffDays}d`;
  return `${Math.floor(diffDays / 7)}w`;
}

interface ClientRosterProps {
  clients: DashboardClient[];
  isLoading: boolean;
  t: (key: string) => string;
}

export function ClientRoster({ clients, isLoading, t }: ClientRosterProps) {
  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
        <div className="px-6 pt-6 pb-4">
          <Skeleton className="h-6 w-28" />
        </div>
        <div className="divide-y divide-border/40">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-5 py-3">
              <Skeleton className="w-8 h-8 rounded-full" />
              <Skeleton className="h-4 w-28 flex-1" />
              <Skeleton className="h-4 w-12" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Sort: active first, needs_attention second, inactive last
  const sortedClients = [...clients].sort((a, b) => statusOrder[b.status] - statusOrder[a.status]);

  return (
    <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
      <div className="px-6 pt-6 pb-4">
        <h3 className="text-[15px] font-medium text-foreground">{t('my_clients')}</h3>
        <p className="text-sm text-muted-foreground mt-0.5">{t('my_clients_desc')}</p>
      </div>

      {sortedClients.length > 0 ? (
        <div className="divide-y divide-border/40 max-h-[240px] overflow-y-auto scrollbar-thin border-t border-border/40">
          {sortedClients.map((client) => {
            const status = statusConfig[client.status];
            const StatusIcon = status.icon;
            const isInactive = client.status === 'inactive';

            return (
              <Link key={client.id} href={`/trainer/${client.id}`}>
                <div
                  className={`group flex items-center gap-3 px-4 py-3 hover:bg-secondary/40 transition-colors cursor-pointer ${isInactive ? 'opacity-50' : ''}`}
                >
                  {/* Avatar + Status */}
                  <div className="relative shrink-0">
                    {client.profile_image_url ? (
                      <Image
                        src={client.profile_image_url}
                        alt={`${client.first_name} ${client.last_name}`}
                        width={36}
                        height={36}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-xs font-normal text-foreground">
                        {client.first_name?.charAt(0)}
                      </div>
                    )}
                    <div
                      className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ${status.bg} flex items-center justify-center border-2 border-card`}
                    >
                      <StatusIcon className={`w-2 h-2 ${status.color}`} />
                    </div>
                  </div>

                  {/* Name + subtitle info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-normal text-foreground truncate">
                        {client.first_name} {client.last_name}
                      </p>
                      {client.goal_phase && (
                        <span
                          className={`hidden sm:inline-flex text-xs font-medium px-1.5 py-0.5 rounded shrink-0 ${phaseColorMap[client.goal_phase]}`}
                        >
                          {t(phaseTranslationMap[client.goal_phase])}
                        </span>
                      )}
                      {!client.has_routine && (
                        <span className="hidden sm:inline-flex text-xs font-medium px-1.5 py-0.5 rounded bg-error/10 text-error shrink-0">
                          {t('no_routine')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {client.streak_days > 0 && (
                        <>
                          <Flame className="w-3 h-3 text-warning inline" /> {client.streak_days}d
                          &middot;{' '}
                        </>
                      )}
                      {client.status === 'active'
                        ? t('status_active')
                        : client.status === 'needs_attention'
                          ? t('status_needs_attention')
                          : t('status_inactive')}
                    </p>
                  </div>

                  {/* Stats columns */}
                  <div className="hidden sm:flex items-center gap-4 shrink-0">
                    <div className="text-center w-12">
                      <p className="text-sm font-normal text-foreground tabular-nums">
                        {client.workouts_this_week}
                      </p>
                      <p className="text-xs text-muted-foreground leading-tight">
                        {t('workouts_week_label')}
                      </p>
                    </div>
                    <div className="text-center w-12">
                      <p className="text-sm font-normal text-foreground tabular-nums">
                        {client.workouts_this_month}
                      </p>
                      <p className="text-xs text-muted-foreground leading-tight">
                        {t('workouts_month_label')}
                      </p>
                    </div>
                    <div className="text-center w-14">
                      <p className="text-sm font-normal text-foreground tabular-nums">
                        {client.last_workout_at ? getRelativeTime(client.last_workout_at) : '—'}
                      </p>
                      <p className="text-xs text-muted-foreground leading-tight">
                        {t('last_workout_short')}
                      </p>
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-10">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
            <Users className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{t('no_clients')}</p>
          <p className="text-xs text-muted-foreground">{t('no_clients_desc')}</p>
        </div>
      )}
    </div>
  );
}
