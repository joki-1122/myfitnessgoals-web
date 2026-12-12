'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, Loader2, Receipt, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import {
  getInvoices,
  getInvoiceByID,
  InvoiceNotFoundError,
  type PaymentQueueItem,
} from '@/lib/adminServices';
import { toast } from 'sonner';
import {
  TIME_RANGES,
  type TimeRangeValue,
  StatusBadge,
  formatAmount,
  formatDateTime,
  PaginationControls,
} from './_billing-shared';

const PAGE_SIZE = 20;

// ─── Invoice detail sheet ─────────────────────────────────────────────────────

function InvoiceDetailSheet({
  token,
  invoiceId,
  open,
  onOpenChange,
}: {
  token: string;
  invoiceId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [invoice, setInvoice] = useState<PaymentQueueItem | null>(null);
  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!open || !invoiceId) return;
    setLoading(true);
    setInvoice(null);
    setNotFound(false);
    getInvoiceByID(token, invoiceId)
      .then(setInvoice)
      .catch((err) => {
        if (err instanceof InvoiceNotFoundError) {
          setNotFound(true);
        } else {
          toast.error('Failed to load invoice. Please try again.');
        }
      })
      .finally(() => setLoading(false));
  }, [open, invoiceId, token]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2 text-[15px] font-medium">
            <Receipt className="h-4 w-4 text-muted-foreground" />
            Invoice Detail
          </SheetTitle>
          <SheetDescription>
            Full billing record for support and operations review.
          </SheetDescription>
        </SheetHeader>

        {loading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {!loading && notFound && (
          <p className="text-muted-foreground py-12 text-center text-sm">Invoice not found.</p>
        )}

        {!loading && invoice && (
          <div className="mt-6 flex flex-col gap-5">
            {/* Status + Amount */}
            <div className="flex items-center justify-between rounded-xl border border-border/60 p-4">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground/70 mb-1">
                  Amount
                </p>
                <p className="text-2xl font-light tabular-nums">
                  {formatAmount(invoice.amount, invoice.currency)}
                </p>
              </div>
              <StatusBadge status={invoice.status} />
            </div>

            {/* Trainer */}
            <div>
              <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                Trainer
              </p>
              <div className="rounded-xl border border-border/60 p-3 flex flex-col gap-1">
                <p className="font-normal">{invoice.trainer_name}</p>
                <p className="text-muted-foreground text-sm">{invoice.trainer_email}</p>
                <p className="text-muted-foreground font-mono text-xs mt-1">
                  ID: {invoice.trainer_id}
                </p>
              </div>
            </div>

            <Separator />

            {/* Description */}
            {invoice.description && (
              <div>
                <p className="mb-1 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                  Description
                </p>
                <p className="text-sm">{invoice.description}</p>
              </div>
            )}

            {/* Stripe IDs */}
            <div>
              <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                Stripe References
              </p>
              <div className="rounded-xl border border-border/60 divide-y divide-border/40 text-sm">
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-muted-foreground shrink-0">Payment ID</span>
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-mono text-xs truncate">{invoice.stripe_payment_id}</span>
                    <a
                      href={`https://dashboard.stripe.com/payments/${invoice.stripe_payment_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center justify-between px-3 py-2 gap-2">
                  <span className="text-muted-foreground shrink-0">Subscription ID</span>
                  <div className="flex items-center gap-1 min-w-0">
                    <span className="font-mono text-xs truncate">
                      {invoice.stripe_subscription_id}
                    </span>
                    <a
                      href={`https://dashboard.stripe.com/subscriptions/${invoice.stripe_subscription_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-muted-foreground hover:text-foreground"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {/* Timestamps */}
            <div>
              <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                Timestamps
              </p>
              <div className="rounded-xl border border-border/60 divide-y divide-border/40 text-sm">
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-muted-foreground">Created</span>
                  <span className="font-mono text-xs">{formatDateTime(invoice.created_at)}</span>
                </div>
                <div className="flex items-center justify-between px-3 py-2">
                  <span className="text-muted-foreground">Updated</span>
                  <span className="font-mono text-xs">{formatDateTime(invoice.updated_at)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function BillingInvoicesTab({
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
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  const loadInvoices = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const found = TIME_RANGES.find((r) => r.value === timeRange);
        const rangeMs = found?.ms ?? null;
        const from = rangeMs !== null ? Date.now() - rangeMs : undefined;
        const data = await getInvoices(token, {
          page: p,
          page_size: PAGE_SIZE,
          status: status !== 'all' ? status : undefined,
          search: debouncedSearch || undefined,
          from,
        });
        setItems(data.items);
        setTotalPages(data.total_pages);
        setTotal(data.total_items);
      } catch {
        setItems([]);
        setTotalPages(1);
        setTotal(0);
      } finally {
        setLoading(false);
      }
    },
    [token, status, debouncedSearch, timeRange],
  );

  useEffect(() => {
    setPage(1);
    loadInvoices(1);
  }, [loadInvoices]);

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

  const handleRowClick = useCallback((item: PaymentQueueItem) => {
    setSelectedId(item.id);
    setSheetOpen(true);
  }, []);

  return (
    <>
      <Card className="rounded-xl bg-card border border-border/60 shadow-none">
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 text-muted-foreground" />
                <CardTitle className="text-[15px] font-medium">Billing &amp; Invoices</CardTitle>
              </div>
              <CardDescription className="mt-1">
                {loading
                  ? 'Loading…'
                  : `${total} invoice${total !== 1 ? 's' : ''} across all statuses`}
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
                  <SelectItem value="succeeded">Succeeded</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="canceled">Canceled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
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
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Stripe Payment ID</TableHead>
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
                    No invoices found.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((item) => (
                  <TableRow
                    key={item.id}
                    className="cursor-pointer hover:bg-secondary/40"
                    onClick={() => handleRowClick(item)}
                  >
                    <TableCell>
                      <div className="font-normal">{item.trainer_name}</div>
                      <div className="text-muted-foreground text-xs">{item.trainer_email}</div>
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                      {formatDateTime(item.created_at)}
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
              loadInvoices(next);
            }}
          />
        </CardContent>
      </Card>

      <InvoiceDetailSheet
        token={token}
        invoiceId={selectedId}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
      />
    </>
  );
}
