'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale } from 'next-intl';
import { Users } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { DashboardClient } from '@/models/dashboard';
import ChartRangeSelect from '@/components/charts/ChartRangeSelect';
import { ChartRangePreset, getRangeDateParams } from '@/lib/chart-range';
import { getClientWorkouts } from '@/lib/services';

const STATUS_DOT = {
  active: 'bg-success',
  needs_attention: 'bg-warning',
  inactive: 'bg-muted-foreground/50',
} as const;

const STATUS_LEGEND = [
  { status: 'active', labelKey: 'status_active' },
  { status: 'needs_attention', labelKey: 'status_needs_attention' },
  { status: 'inactive', labelKey: 'status_inactive' },
] as const;

const PAGE_SIZE = 250;
const CONCURRENCY = 4;

interface ClientActivityChartProps {
  clients: DashboardClient[];
  isLoading: boolean;
  t: (key: string) => string;
}

function getLastWorkoutMs(client: DashboardClient) {
  const ts = new Date(client.last_workout_at ?? '').getTime();
  return Number.isNaN(ts) ? 0 : ts;
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

async function fetchWorkoutCount(
  clientId: string,
  locale: string,
  from: string,
  to: string,
): Promise<number> {
  const res = await getClientWorkouts(clientId, locale, 1, PAGE_SIZE, from, to);
  const data = res.data as Record<string, unknown>;

  // Prefer server-reported total — avoids downloading all workout objects
  const serverTotal = Number(data.total_items ?? data.count ?? data.total);
  if (Number.isFinite(serverTotal) && serverTotal >= 0) return serverTotal;

  // Fallback: count items in the first page
  const items = Array.isArray(data)
    ? data
    : Array.isArray(data.items)
      ? data.items
      : Array.isArray(data.results)
        ? data.results
        : [];
  return items.length;
}

export function ClientActivityChart({ clients, isLoading, t }: ClientActivityChartProps) {
  const locale = useLocale();
  const [rangePreset, setRangePreset] = useState<ChartRangePreset>('90d');
  const [countByClientId, setCountByClientId] = useState<Record<string, number>>({});
  const [isActivityLoading, setIsActivityLoading] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const range = useMemo(() => getRangeDateParams(rangePreset), [rangePreset]);
  const rangeKey = `${range.from}:${range.to}:${clients.map((c) => c.id).join(',')}`;

  useEffect(() => {
    if (isLoading || clients.length === 0) {
      setCountByClientId({});
      setLoadedKey(clients.length === 0 ? rangeKey : null);
      setIsActivityLoading(false);
      return;
    }

    let current = true;
    setIsActivityLoading(true);

    mapWithConcurrency(clients, CONCURRENCY, async (client) => {
      try {
        const count = await fetchWorkoutCount(client.id, locale, range.from, range.to);
        return [client.id, count] as const;
      } catch {
        return [client.id, 0] as const;
      }
    }).then((entries) => {
      if (!current) return;
      setCountByClientId(Object.fromEntries(entries));
      setLoadedKey(rangeKey);
      setIsActivityLoading(false);
    });

    return () => {
      current = false;
    };
    // rangeKey encodes range.from, range.to, and client IDs — no need to list them separately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeKey, isLoading, locale]);

  const getCount = useCallback(
    (client: DashboardClient) => countByClientId[client.id] ?? 0,
    [countByClientId],
  );

  const sorted = useMemo(
    () =>
      [...clients].sort(
        (a, b) => getCount(b) - getCount(a) || getLastWorkoutMs(b) - getLastWorkoutMs(a),
      ),
    [clients, getCount],
  );

  const maxCount = Math.max(...sorted.map(getCount), 1);
  const showSkeleton =
    isLoading || isActivityLoading || (clients.length > 0 && loadedKey !== rangeKey);

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6 flex flex-col h-full min-h-[320px]">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-medium text-foreground">{t('client_activity_title')}</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{t('client_activity_desc')}</p>
        </div>
        <ChartRangeSelect
          value={rangePreset}
          onChange={setRangePreset}
          options={['7d', '14d', '30d', '90d', '180d', '365d']}
          labels={{
            '7d': t('range_7d'),
            '14d': t('range_14d'),
            '30d': t('range_30d'),
            '90d': t('range_90d'),
            '180d': t('range_180d'),
            '365d': t('range_365d'),
          }}
        />
      </div>

      {showSkeleton ? (
        <div className="flex-1 space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-6 w-full rounded" />
          ))}
        </div>
      ) : sorted.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center rounded-lg border border-dashed border-border/60 p-6">
          <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mb-3">
            <Users className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-sm font-medium text-foreground">{t('no_clients')}</p>
          <p className="text-xs text-muted-foreground">{t('no_clients_desc')}</p>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-1.5 px-0.5">
            <span className="text-[13px] text-muted-foreground w-24 shrink-0" />
            <span className="text-[13px] text-muted-foreground flex-1">
              {t('client_workouts_bar_label')}
            </span>
            <span className="text-[13px] text-muted-foreground w-14 text-right">
              {t('client_activity_count_label')}
            </span>
          </div>

          <div className="flex-1 space-y-2.5">
            {sorted.map((client) => {
              const count = getCount(client);
              const name = `${client.first_name} ${client.last_name.charAt(0)}.`;

              return (
                <div key={client.id} className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${STATUS_DOT[client.status]}`} />
                  <span className="text-sm font-normal text-foreground w-24 shrink-0 truncate">
                    {name}
                  </span>
                  <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all duration-500"
                      style={{ width: count > 0 ? `${(count / maxCount) * 100}%` : '0%' }}
                    />
                  </div>
                  <span className="text-sm font-normal tabular-nums w-14 text-right shrink-0 text-foreground">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 border-t border-border/40 pt-3 text-xs text-muted-foreground">
            {STATUS_LEGEND.map((item) => (
              <span key={item.status} className="inline-flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[item.status]}`} />
                {t(item.labelKey)}
              </span>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
