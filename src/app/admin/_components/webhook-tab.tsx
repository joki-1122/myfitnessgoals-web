'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  getWebhookStats,
  getWebhookEvents,
  type WebhookStats,
  type WebhookEvent,
} from '@/lib/adminServices';
import {
  TIME_RANGES,
  type TimeRangeValue,
  PaginationControls,
  formatDateTime,
} from './_billing-shared';

// ─── Constants ────────────────────────────────────────────────────────────────

const CATEGORY_BAR_COLOR: Record<string, string> = {
  checkout: 'bg-info',
  subscription: 'bg-success',
  invoice: 'bg-warning',
};

const CATEGORY_BADGE_CLASS: Record<string, string> = {
  checkout: 'border-info/30 bg-info/10 text-info',
  subscription: 'border-success/30 bg-success/10 text-success',
  invoice: 'border-warning/30 bg-warning/10 text-warning',
};

const PAGE_SIZE = 20;

// ─── Small helpers ────────────────────────────────────────────────────────────

function CategoryBadge({ category }: { category: string }) {
  const cls = CATEGORY_BADGE_CLASS[category] ?? 'border-muted bg-muted text-foreground';
  return (
    <Badge variant="outline" className={`capitalize ${cls}`}>
      {category}
    </Badge>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function WebhookTab({
  token,
  tableMaxHeight = 'calc(100vh - 435px)',
}: {
  token: string;
  tableMaxHeight?: string;
}) {
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('all');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  const [stats, setStats] = useState<WebhookStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [events, setEvents] = useState<WebhookEvent[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [eventsLoading, setEventsLoading] = useState(false);

  const rangeMs = TIME_RANGES.find((r) => r.value === timeRange)!.ms;
  const getFromMs = useCallback(
    () => (rangeMs !== null ? Date.now() - rangeMs : undefined),
    [rangeMs],
  );

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const data = await getWebhookStats(token, getFromMs());
      setStats(data);
    } catch {
      setStats(null);
    } finally {
      setStatsLoading(false);
    }
  }, [token, getFromMs]);

  const loadEvents = useCallback(
    async (p: number) => {
      setEventsLoading(true);
      try {
        const data = await getWebhookEvents(
          token,
          p,
          PAGE_SIZE,
          getFromMs(),
          undefined,
          category !== 'all' ? category : undefined,
        );
        setEvents(data.items);
        setTotalPages(data.total_pages);
      } catch {
        setEvents([]);
        setTotalPages(1);
      } finally {
        setEventsLoading(false);
      }
    },
    [token, getFromMs, category],
  );

  useEffect(() => {
    setPage(1);
    loadStats();
    loadEvents(1);
  }, [loadStats, loadEvents]);

  // Defensive: `stats?.by_type.map(...)` only protects the property access,
  // not the method call. If the backend ever returns a partial WebhookStats
  // (e.g. mid-deploy), `by_type` could be undefined and `.map` would throw.
  const byType = stats?.by_type ?? [];
  const maxCount = Math.max(...byType.map((b) => b.count), 1);

  return (
    <div className="flex flex-col gap-4">
      {/* ── Stats row ── */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Total processed */}
        <Card className="rounded-xl bg-card border border-border/60 shadow-none">
          <CardHeader className="pb-2">
            <CardDescription>Total processed</CardDescription>
            <CardTitle className="text-3xl font-light tabular-nums">
              {statsLoading ? '—' : (stats?.total_processed ?? '—')}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground flex items-center gap-2 text-sm">
            <Activity className="h-4 w-4 text-muted-foreground" />
            Webhook events in selected period
          </CardContent>
        </Card>

        {/* Event type distribution */}
        <Card className="rounded-xl bg-card border border-border/60 shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-[15px] font-medium">Event Type Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <p className="text-muted-foreground text-sm">Loading…</p>
            ) : byType.length === 0 ? (
              <p className="text-muted-foreground text-sm">No data for this period.</p>
            ) : (
              <div className="flex flex-col gap-3">
                {byType.map((item) => (
                  <div key={item.type} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono">{item.type}</span>
                      <span className="text-muted-foreground tabular-nums">{item.count}</span>
                    </div>
                    <div className="bg-secondary h-2 w-full overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-all ${CATEGORY_BAR_COLOR[item.category] ?? 'bg-primary'}`}
                        style={{ width: `${(item.count / maxCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Events table ── */}
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">Recent Events</CardTitle>
              <CardDescription>Processed webhook event log.</CardDescription>
            </div>
            {/* Filter bar */}
            <div className="flex flex-wrap gap-2">
              <Select value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRangeValue)}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIME_RANGES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  <SelectItem value="checkout">Checkout</SelectItem>
                  <SelectItem value="subscription">Subscription</SelectItem>
                  <SelectItem value="invoice">Invoice</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table
            containerClassName="overflow-auto scrollbar-thin"
            style={{ maxHeight: tableMaxHeight, minHeight: '200px' }}
          >
            <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
              <TableRow>
                <TableHead>Event ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Processed At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {eventsLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    No events for this period.
                  </TableCell>
                </TableRow>
              ) : (
                events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="text-muted-foreground font-mono text-xs">
                      {event.id}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{event.type}</TableCell>
                    <TableCell>
                      <CategoryBadge category={event.category} />
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {formatDateTime(event.processed_at)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            onPageChange={(next) => {
              setPage(next);
              loadEvents(next);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
