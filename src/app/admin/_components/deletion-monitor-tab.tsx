'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ShieldAlert, Loader2, Search, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { getDeletionRecords, type AccountDeletionRecord } from '@/lib/adminServices';
import {
  TIME_RANGES,
  type TimeRangeValue,
  formatDateTime,
  PaginationControls,
} from './_billing-shared';

const STATUS_BADGE: Record<string, string> = {
  completed: 'border-success/30 bg-success/10 text-success',
  partial: 'border-warning/30 bg-warning/10 text-warning',
  failed: 'border-error/30 bg-error/10 text-error',
  in_progress: 'border-info/30 bg-info/10 text-info',
};

const PAGE_SIZE = 20;

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_BADGE[status] ?? 'border-muted bg-muted text-foreground';
  return (
    <Badge variant="outline" className={`capitalize ${cls}`}>
      {status.replace('_', ' ')}
    </Badge>
  );
}

export function DeletionMonitorTab({
  token,
  staleCount = 0,
  tableMaxHeight = 'calc(100vh - 435px)',
}: {
  token: string;
  staleCount?: number;
  tableMaxHeight?: string;
}) {
  const [statusFilter, setStatusFilter] = useState('all');
  const [accountTypeFilter, setAccountTypeFilter] = useState('all');
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<AccountDeletionRecord[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const rangeMs = TIME_RANGES.find((r) => r.value === timeRange)?.ms ?? null;
        const from = rangeMs != null ? Date.now() - rangeMs : undefined;
        const data = await getDeletionRecords(
          token,
          p,
          PAGE_SIZE,
          statusFilter !== 'all' ? statusFilter : undefined,
          accountTypeFilter !== 'all' ? accountTypeFilter : undefined,
          debouncedSearch || undefined,
          from,
        );
        setItems(data.items);
        setTotalPages(data.total_pages);
        setTotalItems(data.total_items);
      } catch {
        setItems([]);
        setTotalPages(1);
        setTotalItems(0);
      } finally {
        setLoading(false);
      }
    },
    [token, statusFilter, accountTypeFilter, debouncedSearch, timeRange],
  );

  useEffect(() => {
    setPage(1);
    load(1);
  }, [load]);
  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const handleSearch = useCallback((v: string) => {
    setSearchInput(v);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedSearch(v), 400);
  }, []);

  return (
    <div className="flex flex-col gap-4">
      {staleCount > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>{staleCount}</strong> deletion{staleCount !== 1 ? 's' : ''} stuck in progress
            (&gt;30 min) — manual follow-up required.
          </span>
        </div>
      )}

      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-warning" />
                <CardTitle className="text-[15px] font-medium">Account Deletion Monitor</CardTitle>
              </div>
              <CardDescription className="mt-1">
                {loading
                  ? 'Loading…'
                  : `${totalItems} deletion record${totalItems !== 1 ? 's' : ''}`}
              </CardDescription>
            </div>

            <div className="flex flex-wrap gap-2">
              {/* Email search — backend hashes it, no PII stored */}
              <div className="relative">
                {searchInput !== debouncedSearch ? (
                  <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                ) : (
                  <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                )}
                <Input
                  value={searchInput}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search by email…"
                  className="w-48 pl-9"
                />
              </div>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="partial">Partial</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="in_progress">In progress</SelectItem>
                </SelectContent>
              </Select>

              <Select value={accountTypeFilter} onValueChange={setAccountTypeFilter}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="trainer">Trainer</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                </SelectContent>
              </Select>

              <Select value={timeRange} onValueChange={(v) => setTimeRange(v as TimeRangeValue)}>
                <SelectTrigger className="w-32">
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
                <TableHead className="w-72 min-w-64">Account ID</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Failed step</TableHead>
                <TableHead>Requested</TableHead>
                <TableHead>Completed</TableHead>
                <TableHead>Purge after</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    Loading…
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No deletion records found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {r.account_id}
                    </TableCell>
                    <TableCell className="capitalize">{r.account_type}</TableCell>
                    <TableCell>
                      <StatusBadge status={r.status} />
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.failed_step ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateTime(r.requested_at)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {r.completed_at ? formatDateTime(r.completed_at) : '—'}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDateTime(r.purge_after)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <PaginationControls
            page={page}
            totalPages={totalPages}
            onPageChange={(n) => {
              setPage(n);
              load(n);
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
