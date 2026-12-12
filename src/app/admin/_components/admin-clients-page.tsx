'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Loader2, Search, TrendingUp, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import { Input } from '@/components/ui/input';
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
  getAdminClients,
  getAdminClientStats,
  getAdminTrainers,
  type LastActiveSort,
} from '@/lib/adminServices';
import { formatRelativeTime } from '@/lib/date-utils';
import type { AdminClient, AdminClientStats, DailySignup } from '@/models/admin-client';
import type { Trainer } from '@/models/trainer';
import { PaginationControls } from './_billing-shared';
import { LastActiveSortHeader, nextLastActiveSort } from './last-active-sort-header';

const PAGE_SIZE = 20;
const STATS_DAYS = 30;
const UNASSIGNED_VALUE = '__unassigned__';
const ALL_VALUE = 'all';

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(date);
}

function clientInitials(client: AdminClient) {
  return `${client.first_name[0] ?? ''}${client.last_name[0] ?? ''}`.toUpperCase();
}

const signupsChartConfig: ChartConfig = {
  count: { label: 'New clients', color: 'var(--color-chart-2)' },
};

/** X-axis tick: ISO date → short "May 27". */
function formatTickDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
}

function SignupsTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: DailySignup }[];
}) {
  if (!active || !payload?.length) return null;
  const { date, count } = payload[0].payload;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-subtle text-xs">
      <p className="text-muted-foreground mb-1">{formatDate(date)}</p>
      <p className="font-normal text-foreground tabular-nums">
        {count} new {count === 1 ? 'client' : 'clients'}
      </p>
    </div>
  );
}

/**
 * StatsStrip — three count cards plus a daily-acquisition bar chart.
 *
 * The chart uses recharts (matching the dashboard's WeeklyActivityChart) so it
 * carries real X/Y axes, gridlines, and a date+count tooltip instead of a bare
 * sparkline — admins can read the per-day signup count off the axis directly.
 */
function StatsStrip({ stats }: { stats: AdminClientStats | null }) {
  if (!stats) {
    return (
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardContent className="py-6 text-muted-foreground text-sm">Loading stats…</CardContent>
      </Card>
    );
  }

  const hasSignups = stats.daily_signups.some((d) => d.count > 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard label="Total clients" value={stats.total_clients.toLocaleString()} />
        <StatCard label="New, last 7 days" value={stats.new_last_7_days.toLocaleString()} />
        <StatCard label="New, last 30 days" value={stats.new_last_30_days.toLocaleString()} />
      </div>

      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-[15px] font-medium">New clients per day</CardTitle>
          <CardDescription className="text-[11px] uppercase tracking-wider text-muted-foreground/70">
            Last {STATS_DAYS} days
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-0">
          {hasSignups ? (
            <ChartContainer config={signupsChartConfig} className="!aspect-auto h-44 w-full">
              <BarChart
                data={stats.daily_signups}
                margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={24}
                  interval="preserveStartEnd"
                  fontSize={10}
                  tick={{ fill: 'var(--muted-foreground)' }}
                  tickFormatter={formatTickDate}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  width={32}
                  fontSize={10}
                  tick={{ fill: 'var(--muted-foreground)' }}
                />
                <Tooltip
                  content={<SignupsTooltip />}
                  cursor={{ fill: 'var(--muted)', opacity: 0.4 }}
                />
                <Bar dataKey="count" fill="var(--color-chart-2)" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ChartContainer>
          ) : (
            <div className="flex h-44 flex-col items-center justify-center rounded-lg border border-dashed border-border/60">
              <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-secondary">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">No signups in this window</p>
              <p className="text-xs text-muted-foreground">New client signups will appear here.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="rounded-xl bg-card border border-border/60 shadow-none">
      <CardHeader className="pb-1.5">
        <CardDescription className="text-[11px] uppercase tracking-wider text-muted-foreground/70">
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="text-2xl font-normal text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}

export function AdminClientsPage({ token }: { token: string }) {
  const [clients, setClients] = useState<AdminClient[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Trainer filter value: ALL_VALUE = no filter, UNASSIGNED_VALUE = clients
  // without an active contract, anything else = a trainer UUID.
  const [trainerFilter, setTrainerFilter] = useState(ALL_VALUE);

  // Server-side "Last active" sort. Cycles off (newest signup first) →
  // 'last_active_desc' (most recently active first) → 'last_active' (most
  // dormant first) → off.
  const [lastActiveSort, setLastActiveSort] = useState<LastActiveSort | undefined>(undefined);

  const [stats, setStats] = useState<AdminClientStats | null>(null);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [error, setError] = useState<string | null>(null);

  // ── Load the trainer list once for the filter dropdown. We page through
  // all trainers up front because the dropdown needs the full set; for a
  // larger user base this would become a searchable async picker.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all: Trainer[] = [];
        let p = 1;
        // Cap at 5 pages * 100 = 500 to avoid pathological loads.
        while (p <= 5) {
          const resp = await getAdminTrainers(token, p, 100);
          all.push(...resp.items);
          if (p >= resp.total_pages || resp.items.length === 0) break;
          p += 1;
        }
        if (!cancelled) setTrainers(all);
      } catch {
        if (!cancelled) setError('Failed to load trainer filter options');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // ── Load stats once. (No reload on filter changes — stats are about the
  // platform, not the current filtered slice.)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getAdminClientStats(token, STATS_DAYS);
        if (!cancelled) setStats(data);
      } catch {
        if (!cancelled) setError('Failed to load client stats');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  // ── Load one page of clients on (page, search, trainerFilter, sort) change.
  const load = useCallback(
    async (p: number, q: string, filter: string, sort: LastActiveSort | undefined) => {
      setLoading(true);
      // Clear any stale error so a successful retry hides the banner.
      setError(null);
      try {
        const trainerId = filter !== ALL_VALUE && filter !== UNASSIGNED_VALUE ? filter : undefined;
        const unassigned = filter === UNASSIGNED_VALUE ? true : undefined;
        const data = await getAdminClients(
          token,
          p,
          PAGE_SIZE,
          q || undefined,
          trainerId,
          unassigned,
          sort,
        );
        setClients(data.items);
        setTotalPages(data.total_pages);
        setTotalItems(data.total_items);
      } catch {
        setError('Failed to load clients');
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    load(page, search, trainerFilter, lastActiveSort);
  }, [load, page, search, trainerFilter, lastActiveSort]);

  // Page reset on trainerFilter change is co-located in handleTrainerFilterChange
  // below so the page + filter updates batch into one render — avoids a wasted
  // fetch at the stale page before a second render resets to page 1.

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setSearch(value);
    }, 400);
  };

  // Reset page in the same event that updates the filter so React batches both
  // setState calls and the load effect re-runs exactly once with (filter, page=1).
  const handleTrainerFilterChange = (value: string) => {
    setTrainerFilter(value);
    setPage(1);
  };

  const handleSortToggle = () => {
    setLastActiveSort(nextLastActiveSort);
    setPage(1);
  };

  const trainerOptions = useMemo(
    () =>
      trainers
        .map((t) => {
          const fullName = `${t.first_name} ${t.last_name}`.trim();
          return {
            id: t.id,
            name: fullName || t.email || t.id,
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    [trainers],
  );

  const filterIsActive = trainerFilter !== ALL_VALUE;

  return (
    <div className="space-y-4">
      <StatsStrip stats={stats} />

      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle className="text-[15px] font-medium">Clients</CardTitle>
              <CardDescription>
                {totalItems.toLocaleString()} total
                {filterIsActive ? ' (filtered)' : ''}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                {searchInput !== search ? (
                  <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                ) : (
                  <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                )}
                <Input
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search name or email…"
                  className="pl-9 h-9"
                />
              </div>

              <Select value={trainerFilter} onValueChange={handleTrainerFilterChange}>
                <SelectTrigger className="w-56 h-9 text-sm">
                  <SelectValue placeholder="All trainers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL_VALUE}>All trainers</SelectItem>
                  <SelectItem value={UNASSIGNED_VALUE}>Unassigned</SelectItem>
                  {trainerOptions.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {filterIsActive && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 rounded-full text-xs text-muted-foreground px-2"
                  onClick={() => handleTrainerFilterChange(ALL_VALUE)}
                >
                  Clear
                </Button>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}
        </CardHeader>

        <CardContent>
          <Table
            containerClassName="overflow-auto scrollbar-thin"
            style={{ maxHeight: 'calc(100vh - 360px)', minHeight: '200px' }}
          >
            <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
              <TableRow>
                <TableHead className="w-10"></TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Sex</TableHead>
                <TableHead>Signed up</TableHead>
                <TableHead>Assigned trainer</TableHead>
                <TableHead>
                  <LastActiveSortHeader sort={lastActiveSort} onToggle={handleSortToggle} />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No clients match the current filters.
                  </TableCell>
                </TableRow>
              ) : (
                clients.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <Avatar className="h-8 w-8">
                        {c.profile_image_url && (
                          <AvatarImage
                            src={c.profile_image_url}
                            alt={`${c.first_name} ${c.last_name}`.trim()}
                          />
                        )}
                        <AvatarFallback className="bg-secondary/60 text-foreground/80 text-xs font-medium">
                          {clientInitials(c) || <Users className="h-3.5 w-3.5" />}
                        </AvatarFallback>
                      </Avatar>
                    </TableCell>
                    <TableCell className="font-normal text-sm">
                      {c.first_name} {c.last_name}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">{c.email}</TableCell>
                    <TableCell className="text-xs uppercase text-muted-foreground">
                      {c.sex || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(c.created_at)}
                    </TableCell>
                    <TableCell className="text-sm">
                      {c.assigned_trainer_name ? (
                        // `justify-center` keeps the trainer name + extras
                        // badge centered within the cell so multi-trainer
                        // rows line up with the centered `Unassigned` badge
                        // on rows below.
                        <div className="flex items-center justify-center gap-1">
                          <span>{c.assigned_trainer_name}</span>
                          {c.additional_trainers_count > 0 && (
                            <Badge
                              variant="outline"
                              className="text-[11px] px-1.5 py-0.5 text-muted-foreground"
                            >
                              +{c.additional_trainers_count} more
                            </Badge>
                          )}
                        </div>
                      ) : (
                        <Badge
                          variant="outline"
                          className="border-warning/30 bg-warning/10 text-warning text-[11px] px-1.5 py-0.5"
                        >
                          Unassigned
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.last_active_at === c.created_at ? (
                        <Badge
                          variant="outline"
                          className="border-border bg-muted text-muted-foreground text-[11px] px-1.5 py-0.5"
                        >
                          Not yet active
                        </Badge>
                      ) : (
                        formatRelativeTime(c.last_active_at)
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls page={page} totalPages={totalPages} onPageChange={setPage} />
        </CardContent>
      </Card>
    </div>
  );
}
