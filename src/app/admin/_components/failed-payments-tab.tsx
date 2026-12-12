'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, Search } from 'lucide-react';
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
import { getPaymentQueue, type PaymentQueueItem } from '@/lib/adminServices';
import {
  TIME_RANGES,
  type TimeRangeValue,
  StatusBadge,
  formatAmount,
  formatDateTime,
  PaginationControls,
} from './_billing-shared';

const PAGE_SIZE = 20;

// ─── Main component ───────────────────────────────────────────────────────────

export function FailedPaymentsTab({
  token,
  tableMaxHeight = 'calc(100vh - 435px)',
}: {
  token: string;
  tableMaxHeight?: string;
}) {
  const [status, setStatus] = useState('all');
  const [timeRange, setTimeRange] = useState<TimeRangeValue>('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [page, setPage] = useState(1);

  const [items, setItems] = useState<PaymentQueueItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadQueue = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const rangeMs = TIME_RANGES.find((r) => r.value === timeRange)?.ms ?? null;
        const from = rangeMs !== null ? Date.now() - rangeMs : undefined;
        const data = await getPaymentQueue(
          token,
          p,
          PAGE_SIZE,
          status !== 'all' ? status : undefined,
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
    [token, status, debouncedSearch, timeRange],
  );

  useEffect(() => {
    setPage(1);
    loadQueue(1);
  }, [loadQueue]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(value);
    }, 400);
  }, []);

  return (
    <Card className="rounded-xl bg-card border border-border/60 shadow-none">
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-error" />
              <CardTitle className="text-[15px] font-medium">Failed Payments Queue</CardTitle>
            </div>
            <CardDescription className="mt-1">
              {loading
                ? 'Loading…'
                : `${totalItems} record${totalItems !== 1 ? 's' : ''} requiring attention`}
            </CardDescription>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap gap-2">
            {/* Search */}
            <div className="relative">
              {searchInput !== debouncedSearch ? (
                <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
              ) : (
                <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
              )}
              <Input
                value={searchInput}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search trainer…"
                className="w-48 pl-9"
              />
            </div>

            {/* Status filter */}
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
                <SelectItem value="canceled">Canceled</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
              </SelectContent>
            </Select>

            {/* Date range filter */}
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
              <TableHead>Trainer</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Payment ID</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  Loading…
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  No problematic payments found.
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => (
                <TableRow key={item.stripe_payment_id}>
                  <TableCell>
                    <div className="font-normal">{item.trainer_name}</div>
                    <div className="text-muted-foreground text-xs">{item.trainer_email}</div>
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {formatAmount(item.amount, item.currency)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground max-w-48 truncate text-sm">
                    {item.description || '—'}
                  </TableCell>
                  <TableCell className="text-muted-foreground font-mono text-xs">
                    {item.stripe_payment_id}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {formatDateTime(item.created_at)}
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
            loadQueue(next);
          }}
        />
      </CardContent>
    </Card>
  );
}
