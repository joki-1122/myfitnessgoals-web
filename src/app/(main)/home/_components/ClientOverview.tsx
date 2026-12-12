'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Users, AlertTriangle, ChevronRight, Dumbbell, ExternalLink } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DashboardClient } from '@/models/dashboard';

interface ClientOverviewProps {
  clients: DashboardClient[];
  isLoading: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
}

interface StatRowProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  total: number;
  color: string;
  barColor: string;
  onClick?: () => void;
}

function StatRow({ icon, label, value, total, color, barColor, onClick }: StatRowProps) {
  const percent = total > 0 ? (value / total) * 100 : 0;
  const clickable = onClick && value > 0;

  return (
    <button
      onClick={clickable ? onClick : undefined}
      className={`w-full text-left ${clickable ? 'cursor-pointer hover:opacity-80 transition-opacity' : 'cursor-default'}`}
      disabled={!clickable}
    >
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          {icon}
          <span className="text-sm text-foreground">{label}</span>
          {clickable && <ExternalLink className="w-3 h-3 text-muted-foreground" />}
        </div>
        <span className={`text-[14px] font-normal tabular-nums shrink-0 ${color}`}>
          {value}/{total}
        </span>
      </div>
      {total > 0 && (
        <div className="h-2 rounded-full bg-secondary overflow-hidden">
          <div
            className={`h-full rounded-full ${barColor} transition-all duration-700 ease-out`}
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </button>
  );
}

function getDaysAgo(dateString: string | null): string {
  if (!dateString) return '—';
  const days = Math.floor((Date.now() - new Date(dateString).getTime()) / 86400000);
  if (days === 0) return '<1d';
  return `${days}d`;
}

function isToday(dateString: string | null): boolean {
  if (!dateString) return false;
  const d = new Date(dateString);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

interface ClientListDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  titleIcon: React.ReactNode;
  clients: DashboardClient[];
  subtitle: (client: DashboardClient) => string;
  t: (key: string, values?: Record<string, string | number>) => string;
}

function ClientListDialog({
  open,
  onOpenChange,
  title,
  titleIcon,
  clients,
  subtitle,
  t,
}: ClientListDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {titleIcon}
            {title} ({clients.length})
          </DialogTitle>
        </DialogHeader>
        <div className="max-h-[400px] overflow-y-auto -mx-2">
          {clients.map((client) => (
            <Link
              key={client.id}
              href={`/trainer/${client.id}`}
              onClick={() => onOpenChange(false)}
            >
              <div className="group flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-secondary/40 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-normal text-foreground shrink-0">
                    {client.first_name?.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-normal text-foreground truncate">
                      {client.first_name} {client.last_name}
                    </p>
                    <p className="text-[13px] text-muted-foreground">{subtitle(client)}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </Link>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ClientOverview({ clients, isLoading, t }: ClientOverviewProps) {
  const [activeDialog, setActiveDialog] = useState<'today' | 'week' | 'attention' | null>(null);

  if (isLoading) {
    return (
      <div className="rounded-xl bg-card border border-border/60 p-6 flex flex-col h-full min-h-[320px]">
        <Skeleton className="h-5 w-28 mb-4" />
        <div className="flex-1 space-y-5 px-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i}>
              <div className="flex justify-between mb-1.5">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-4 w-10" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const total = clients.length;
  const todayClients = clients.filter((c) => isToday(c.last_workout_at));
  const activeThisWeek = clients.filter((c) => c.workouts_this_week > 0);
  const attentionClients = clients.filter(
    (c) => c.status === 'inactive' || c.status === 'needs_attention',
  );

  return (
    <>
      <div className="rounded-xl bg-card border border-border/60 p-6 flex flex-col h-full min-h-[320px]">
        <h3 className="text-[15px] font-medium text-foreground">{t('client_status')}</h3>
        <p className="text-sm text-muted-foreground mt-0.5 mb-4">{t('client_status_desc')}</p>
        <div className="flex-1 flex flex-col justify-evenly px-2">
          <StatRow
            icon={<Dumbbell className="w-3.5 h-3.5 text-muted-foreground" />}
            label={t('trained_today')}
            value={todayClients.length}
            total={total}
            color="text-foreground"
            barColor="bg-primary/70"
            onClick={() => setActiveDialog('today')}
          />
          <StatRow
            icon={<Users className="w-3.5 h-3.5 text-muted-foreground" />}
            label={t('trained_this_week')}
            value={activeThisWeek.length}
            total={total}
            color="text-foreground"
            barColor="bg-primary/50"
            onClick={() => setActiveDialog('week')}
          />
          <StatRow
            icon={<AlertTriangle className="w-3.5 h-3.5 text-muted-foreground" />}
            label={t('need_attention')}
            value={attentionClients.length}
            total={total}
            color={attentionClients.length > 0 ? 'text-error' : 'text-foreground'}
            barColor="bg-muted-foreground/30"
            onClick={() => setActiveDialog('attention')}
          />
        </div>
      </div>

      {/* Trained today */}
      <ClientListDialog
        open={activeDialog === 'today'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        title={t('trained_today')}
        titleIcon={<Dumbbell className="w-4 h-4 text-primary" />}
        clients={todayClients}
        subtitle={(c) =>
          `${t('workouts_count', { count: c.workouts_this_week })} ${t('this_week').toLowerCase()}`
        }
        t={t}
      />

      {/* Trained this week */}
      <ClientListDialog
        open={activeDialog === 'week'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        title={t('trained_this_week')}
        titleIcon={<Users className="w-4 h-4 text-primary" />}
        clients={activeThisWeek}
        subtitle={(c) =>
          `${t('workouts_count', { count: c.workouts_this_week })} ${t('this_week').toLowerCase()}`
        }
        t={t}
      />

      {/* Need attention */}
      <ClientListDialog
        open={activeDialog === 'attention'}
        onOpenChange={(open) => !open && setActiveDialog(null)}
        title={t('need_attention')}
        titleIcon={<AlertTriangle className="w-4 h-4 text-error" />}
        clients={attentionClients}
        subtitle={(c) => {
          const parts: string[] = [];
          if (c.last_workout_at) {
            parts.push(t('last_workout_ago', { days: getDaysAgo(c.last_workout_at) }));
          } else {
            parts.push(t('no_workout_yet'));
          }
          if (!c.has_routine) parts.push(t('no_routine'));
          return parts.join(' · ');
        }}
        t={t}
      />
    </>
  );
}
