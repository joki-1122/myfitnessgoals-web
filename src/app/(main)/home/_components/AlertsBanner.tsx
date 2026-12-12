'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  FileText,
  UserMinus,
  Users,
  Award,
  AlertTriangle,
  ChevronRight,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AlertType, AlertPriority, UpcomingAlert } from '@/models/dashboard';

const alertIconMap: Record<AlertType, LucideIcon> = {
  contract_expiring: Clock,
  pending_contract: FileText,
  inactive_client: UserMinus,
  unassigned_client: Users,
  milestone: Award,
};

const alertHrefMap: Partial<Record<AlertType, string>> = {
  contract_expiring: '/contract',
  pending_contract: '/contract',
  inactive_client: '/trainer',
  unassigned_client: '/trainer',
};

const priorityStyles: Record<AlertPriority, string> = {
  high: 'border-error/30 bg-error/5',
  medium: 'border-warning/30 bg-warning/5',
  low: 'border-info/30 bg-info/5',
};

interface AlertsBannerProps {
  alerts: UpcomingAlert[];
  t: (key: string) => string;
}

const STORAGE_KEY = 'dashboard-dismissed-alerts';

export function AlertsBanner({ alerts, t }: AlertsBannerProps) {
  const [dismissed, setDismissed] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? new Set<string>(JSON.parse(saved)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  });

  const visibleAlerts = alerts.filter((a) => !dismissed.has(a.id)).slice(0, 3);

  if (visibleAlerts.length === 0) return null;

  const getActionLabel = (type: AlertType): string => {
    switch (type) {
      case 'pending_contract':
        return t('review_action');
      case 'inactive_client':
        return t('check_in');
      case 'unassigned_client':
        return t('assign_routine_action');
      case 'contract_expiring':
        return t('review_action');
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col gap-2 mb-6">
      {visibleAlerts.map((alert) => {
        const AlertIcon = alertIconMap[alert.type] ?? AlertTriangle;
        const href = alertHrefMap[alert.type];
        const actionLabel = getActionLabel(alert.type);

        return (
          <div
            key={alert.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${priorityStyles[alert.priority]} transition-all`}
          >
            <AlertIcon className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-light text-foreground">{alert.title}</p>
              <p className="text-[13px] text-muted-foreground mt-0.5">{alert.description}</p>
            </div>
            {href && actionLabel && (
              <Link
                href={href}
                className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                {actionLabel}
              </Link>
            )}
            <button
              onClick={() =>
                setDismissed((prev) => {
                  const next = new Set(prev).add(alert.id);
                  try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
                  } catch {}
                  return next;
                })
              }
              className="shrink-0 p-2.5 -m-1 rounded-lg hover:bg-secondary/50 text-muted-foreground transition-colors"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
