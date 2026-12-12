'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  BadgeCheck,
  ChevronDown,
  Clock,
  CreditCard,
  Loader2,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Users,
} from 'lucide-react';
import {
  getAdminTrainers,
  patchAccountInternalTrainerAccessByEmail,
  patchTrainerFreeAccess,
  patchTrainerInternal,
  patchTrainerVerified,
  patchTrainerFeatured,
  getAdminStats,
} from '@/lib/adminServices';
import { formatRelativeTime } from '@/lib/date-utils';
import type { Trainer } from '@/models/trainer';
import type { AdminStats, LastActiveSort } from '@/lib/adminServices';
import { PaginationControls } from './_billing-shared';
import { LastActiveSortHeader, nextLastActiveSort } from './last-active-sort-header';

const PAGE_SIZE = 20;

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

function trainerInitials(trainer: Trainer) {
  return `${trainer.first_name[0] ?? ''}${trainer.last_name[0] ?? ''}`.toUpperCase();
}

function trainerAvatar(trainer: Trainer) {
  return trainer.assets.find((a) => a.type === 'profile_image')?.url;
}

function SubscriptionBadge({ trainer }: { trainer: Trainer }) {
  const { subscription_status, current_period_end, last_payment_at } = trainer;
  if (subscription_status === 'active')
    return (
      <div>
        <Badge variant="success">Active</Badge>
        {current_period_end && (
          <div className="text-muted-foreground mt-1 text-xs">
            until {formatDate(current_period_end)}
          </div>
        )}
        {last_payment_at && (
          <div className="text-muted-foreground mt-0.5 text-xs">
            paid {formatDate(last_payment_at)}
          </div>
        )}
      </div>
    );
  if (subscription_status === 'trialing')
    return (
      <div>
        <Badge variant="outline" className="border-info/30 bg-info/10 text-info">
          Trialing
        </Badge>
        {current_period_end && (
          <div className="text-muted-foreground mt-1 text-xs">
            until {formatDate(current_period_end)}
          </div>
        )}
      </div>
    );
  if (subscription_status === 'past_due')
    return (
      <div>
        <Badge variant="outline" className="border-error/30 bg-error/10 text-error">
          Past Due
        </Badge>
        {last_payment_at && (
          <div className="text-muted-foreground mt-1 text-xs">
            last paid {formatDate(last_payment_at)}
          </div>
        )}
      </div>
    );
  if (subscription_status === 'canceled')
    return (
      <div>
        <Badge variant="outline" className="border-border bg-muted text-muted-foreground">
          Canceled
        </Badge>
        {last_payment_at && (
          <div className="text-muted-foreground mt-1 text-xs">
            last paid {formatDate(last_payment_at)}
          </div>
        )}
      </div>
    );
  if (subscription_status === 'unpaid')
    return (
      <Badge variant="outline" className="border-error/30 bg-error/10 text-error">
        Unpaid
      </Badge>
    );
  return <Badge variant="outline">None</Badge>;
}

export default function AdminDashboard({ token }: { token: string }) {
  // ── Stats state ──
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [statsExpanded, setStatsExpanded] = useState(true);
  const tableMaxHeight = statsExpanded ? 'calc(100vh - 580px)' : 'calc(100vh - 405px)';

  // ── Trainers state ──
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const searchDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [subscriptionFilter, setSubscriptionFilter] = useState('all');
  // Server-side "Last active" sort. Cycles off (newest first) →
  // 'last_active_desc' (most recently active first) → 'last_active' (most
  // dormant first) → off.
  const [lastActiveSort, setLastActiveSort] = useState<LastActiveSort | undefined>(undefined);
  const [trainersLoading, setTrainersLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  // Pending verified/featured change awaiting confirmation in the dialog.
  const [pendingToggle, setPendingToggle] = useState<{
    trainer: Trainer;
    kind: 'verified' | 'featured';
    next: boolean;
  } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const openToggleDialog = useCallback(
    (trainer: Trainer, kind: 'verified' | 'featured', next: boolean) => {
      setConfirmError(null);
      setPendingToggle({ trainer, kind, next });
    },
    [],
  );

  const closeToggleDialog = useCallback(() => {
    setConfirmError(null);
    setPendingToggle(null);
  }, []);
  const [testerEmail, setTesterEmail] = useState('');
  const [testerCanViewInternal, setTesterCanViewInternal] = useState(false);
  const [testerAccessSaving, setTesterAccessSaving] = useState(false);
  const [testerAccessStatus, setTesterAccessStatus] = useState<string | null>(null);
  const [showTesterAccess, setShowTesterAccess] = useState(false);

  const loadTrainers = useCallback(
    async (
      p: number,
      q: string,
      vFilter: string,
      subFilter: string,
      sort: LastActiveSort | undefined,
    ) => {
      setTrainersLoading(true);
      try {
        const data = await getAdminTrainers(
          token,
          p,
          PAGE_SIZE,
          q || undefined,
          vFilter !== 'all' ? vFilter : undefined,
          subFilter,
          sort,
        );
        setTrainers(data.items);
        setTotalPages(data.total_pages);
      } finally {
        setTrainersLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    getAdminStats(token)
      .then(setStats)
      .catch(() => setStats(null));
  }, [token]);

  useEffect(() => {
    loadTrainers(page, search, verificationFilter, subscriptionFilter, lastActiveSort);
  }, [loadTrainers, page, search, verificationFilter, subscriptionFilter, lastActiveSort]);

  useEffect(() => {
    return () => {
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    };
  }, []);

  const handleVerificationFilterChange = useCallback((v: string) => {
    setPage(1);
    setVerificationFilter(v);
  }, []);

  const handleSubscriptionFilterChange = useCallback((v: string) => {
    setPage(1);
    setSubscriptionFilter(v);
  }, []);

  const handleSortToggle = useCallback(() => {
    setPage(1);
    setLastActiveSort(nextLastActiveSort);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchInput(value);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => {
      setPage(1);
      setSearch(value);
    }, 400);
  }, []);

  const handleFreeAccessToggle = useCallback(
    async (trainer: Trainer, next: boolean) => {
      setTogglingId(trainer.id);
      setTrainers((prev) =>
        prev.map((t) => (t.id === trainer.id ? { ...t, has_free_access: next } : t)),
      );
      try {
        await patchTrainerFreeAccess(token, trainer.id, next);
      } catch {
        setTrainers((prev) =>
          prev.map((t) => (t.id === trainer.id ? { ...t, has_free_access: !next } : t)),
        );
      } finally {
        setTogglingId(null);
      }
    },
    [token],
  );

  const handleInternalToggle = useCallback(
    async (trainer: Trainer, next: boolean) => {
      const key = `${trainer.id}:internal`;
      setTogglingId(key);
      setTrainers((prev) =>
        prev.map((t) => (t.id === trainer.id ? { ...t, is_internal: next } : t)),
      );
      try {
        await patchTrainerInternal(token, trainer.id, next);
      } catch {
        setTrainers((prev) =>
          prev.map((t) => (t.id === trainer.id ? { ...t, is_internal: !next } : t)),
        );
      } finally {
        setTogglingId(null);
      }
    },
    [token],
  );

  const handleConfirmToggle = useCallback(async () => {
    if (!pendingToggle) return;
    const { trainer, kind, next } = pendingToggle;
    const field = kind === 'verified' ? 'is_verified' : 'is_featured';
    setConfirming(true);
    setConfirmError(null);
    setTrainers((prev) => prev.map((t) => (t.id === trainer.id ? { ...t, [field]: next } : t)));
    try {
      if (kind === 'verified') {
        await patchTrainerVerified(token, trainer.id, next);
      } else {
        await patchTrainerFeatured(token, trainer.id, next);
      }
      setPendingToggle(null);
    } catch {
      // Revert the optimistic update and surface the failure; keep the dialog open to retry.
      setTrainers((prev) => prev.map((t) => (t.id === trainer.id ? { ...t, [field]: !next } : t)));
      setConfirmError('Failed to update. Please try again.');
    } finally {
      setConfirming(false);
    }
  }, [pendingToggle, token]);

  const handleTesterAccessSubmit = useCallback(async () => {
    const email = testerEmail.trim();
    if (!email) return;

    setTesterAccessSaving(true);
    setTesterAccessStatus(null);
    try {
      await patchAccountInternalTrainerAccessByEmail(token, email, testerCanViewInternal);
      setTesterAccessStatus('Saved');
    } catch {
      setTesterAccessStatus('Save failed');
    } finally {
      setTesterAccessSaving(false);
    }
  }, [testerCanViewInternal, testerEmail, token]);

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        {/* Stats Overview */}
        <Card className="overflow-hidden rounded-xl bg-card border border-border/60 shadow-none gap-0 py-0">
          <button
            onClick={() => setStatsExpanded((v) => !v)}
            className="flex items-center justify-between gap-4 px-5 py-3.5 w-full hover:bg-secondary/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-medium text-foreground">Stats Overview</span>
              {stats && (
                <span className="text-xs text-muted-foreground">
                  {stats.total_trainers} trainers
                </span>
              )}
            </div>
            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${statsExpanded ? '' : '-rotate-90'}`}
            />
          </button>

          <div
            className={`grid transition-all duration-200 ${statsExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
          >
            <div className="min-h-0 overflow-hidden">
              <div className="border-t border-border/60 grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border/40">
                {(
                  [
                    {
                      title: 'Subscriptions',
                      rows: [
                        {
                          icon: <Users className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Total trainers',
                          value: stats?.total_trainers ?? '—',
                          sub: stats ? `+${stats.new_trainers_this_month} this month` : '—',
                        },
                        {
                          icon: <CreditCard className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Active subscriptions',
                          value: stats?.active_subscriptions_count ?? '—',
                          sub: stats ? `${stats.trialing_count} trialing` : '—',
                        },
                        {
                          icon: <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Pro plan',
                          value: stats?.pro_plan_count ?? '—',
                          sub: stats ? `${stats.free_access_count} free access` : '—',
                        },
                        {
                          icon: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Expiring soon',
                          value: stats?.expiring_soon_count ?? '—',
                          sub: 'within 30 days',
                        },
                      ],
                    },
                    {
                      title: 'Verification & Access',
                      rows: [
                        {
                          icon: <ShieldAlert className="h-3.5 w-3.5 text-warning" />,
                          iconBg: 'bg-warning/10',
                          label: 'Pending verification',
                          value: stats?.pending_verification_count ?? '—',
                          sub: 'awaiting email',
                        },
                        {
                          icon: <ShieldCheck className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Verified this month',
                          value: stats?.verified_this_month_count ?? '—',
                          sub: 'since 1st',
                        },
                        {
                          icon: <Users className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'New signups this month',
                          value: stats?.new_trainers_this_month ?? '—',
                          sub: 'may need verification',
                        },
                        {
                          icon: <Sparkles className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Free access granted',
                          value: stats?.free_access_count ?? '—',
                          sub: 'admin override',
                        },
                      ],
                    },
                    {
                      title: 'Data Health',
                      rows: [
                        {
                          icon: <Trash2 className="h-3.5 w-3.5 text-error" />,
                          iconBg: 'bg-error/10',
                          label: 'Failed deletions',
                          value: stats?.failed_deletions_count ?? '—',
                          sub: 'pipeline errors',
                          alert: (stats?.failed_deletions_count ?? 0) > 0,
                        },
                        {
                          icon: <Trash2 className="h-3.5 w-3.5 text-warning" />,
                          iconBg: 'bg-warning/10',
                          label: 'Partial deletions',
                          value: stats?.partial_deletions_count ?? '—',
                          sub: 'S3 orphaned',
                        },
                        {
                          icon: <Clock className="h-3.5 w-3.5 text-muted-foreground" />,
                          iconBg: 'bg-secondary',
                          label: 'Stuck in progress',
                          value: stats?.stale_in_progress_deletions ?? '—',
                          sub:
                            (stats?.stale_in_progress_deletions ?? 0) > 0
                              ? 'needs follow-up'
                              : 'all clear',
                        },
                      ],
                    },
                  ] as const
                ).map((section) => (
                  <div key={section.title} className="flex flex-col p-4">
                    <p className="mb-2 text-[11px] uppercase tracking-wider text-muted-foreground/70">
                      {section.title}
                    </p>
                    {section.rows.map((row) => (
                      <div
                        key={row.label}
                        className={`grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-md px-2 py-1.5 transition-colors hover:bg-secondary/40 ${'alert' in row && row.alert ? 'bg-error/10' : ''}`}
                      >
                        <div
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded ${row.iconBg}`}
                        >
                          {row.icon}
                        </div>
                        <span
                          className={`min-w-0 truncate text-sm ${'alert' in row && row.alert ? 'font-normal text-error' : 'text-muted-foreground'}`}
                        >
                          {row.label}
                        </span>
                        <div className="text-right">
                          <span
                            className={`block text-sm tabular-nums leading-none ${'alert' in row && row.alert ? 'text-error' : 'text-foreground'}`}
                          >
                            {row.value}
                          </span>
                          <span className="block text-[11px] leading-tight text-muted-foreground">
                            {row.sub}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {/* Trainers */}
        <Card className="rounded-xl bg-card border border-border/60 shadow-none">
          <CardHeader className="gap-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <CardTitle className="text-[15px] font-medium">Trainers</CardTitle>
                <CardDescription>
                  Manage billing access, internal visibility, and the verified / featured badges
                  shown on public profiles. Changes are saved immediately.
                </CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                <div className="relative w-full sm:w-64">
                  {searchInput !== search ? (
                    <Loader2 className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                  ) : (
                    <Search className="text-muted-foreground absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                  )}
                  <Input
                    value={searchInput}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search by name..."
                    className="pl-9"
                  />
                </div>
                <Select value={verificationFilter} onValueChange={handleVerificationFilterChange}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All accounts</SelectItem>
                    <SelectItem value="verified">Verified</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={subscriptionFilter} onValueChange={handleSubscriptionFilterChange}>
                  <SelectTrigger className="w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All subscriptions</SelectItem>
                    <SelectItem value="active">Paid / Active</SelectItem>
                    <SelectItem value="inactive">Unpaid / Inactive</SelectItem>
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
                  <TableHead className="text-left">Trainer</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Subscription</TableHead>
                  <TableHead>Verification</TableHead>
                  <TableHead>Joined</TableHead>
                  <TableHead>Internal</TableHead>
                  <TableHead>Free Access</TableHead>
                  <TableHead>Verified Badge</TableHead>
                  <TableHead>Featured</TableHead>
                  <TableHead>
                    <LastActiveSortHeader sort={lastActiveSort} onToggle={handleSortToggle} />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trainersLoading ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : trainers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                      No trainers found.
                    </TableCell>
                  </TableRow>
                ) : (
                  trainers.map((trainer) => (
                    <TableRow key={trainer.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={trainerAvatar(trainer)} />
                            <AvatarFallback className="text-xs">
                              {trainerInitials(trainer)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="font-normal">
                              {trainer.first_name} {trainer.last_name}
                            </div>
                            <div className="text-muted-foreground text-xs">{trainer.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {trainer.plan ? (
                          <Badge variant="outline" className="capitalize">
                            {trainer.plan}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <SubscriptionBadge trainer={trainer} />
                      </TableCell>
                      <TableCell>
                        {trainer.verification_status === 'verified' ? (
                          <Badge
                            variant="outline"
                            className="border-success/30 bg-success/10 text-success"
                          >
                            <ShieldCheck className="mr-1 h-3 w-3" />
                            Verified
                          </Badge>
                        ) : trainer.verification_status === 'pending' ? (
                          <Badge
                            variant="outline"
                            className="border-warning/30 bg-warning/10 text-warning"
                          >
                            <ShieldAlert className="mr-1 h-3 w-3" />
                            Pending
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatDate(trainer.created_at)}
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={trainer.is_internal}
                          disabled={togglingId === `${trainer.id}:internal`}
                          onCheckedChange={(next) => handleInternalToggle(trainer, next)}
                        />
                      </TableCell>
                      <TableCell>
                        <Switch
                          checked={trainer.has_free_access}
                          disabled={togglingId === trainer.id}
                          onCheckedChange={(next) => handleFreeAccessToggle(trainer, next)}
                        />
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!trainer.is_verified}
                            onCheckedChange={(next) => openToggleDialog(trainer, 'verified', next)}
                          />
                          {trainer.is_verified && (
                            <BadgeCheck className="h-4 w-4 text-primary" aria-label="Verified" />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!trainer.is_featured}
                            onCheckedChange={(next) => openToggleDialog(trainer, 'featured', next)}
                          />
                          {trainer.is_featured && (
                            <Star
                              className="h-4 w-4 fill-warning text-warning"
                              aria-label="Featured"
                            />
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-sm">
                        {trainer.last_active_at === trainer.created_at ? (
                          <Badge
                            variant="outline"
                            className="border-border bg-muted text-muted-foreground"
                          >
                            Not yet active
                          </Badge>
                        ) : (
                          (formatRelativeTime(trainer.last_active_at) ?? '—')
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

        {/* Internal Tester Access */}
        <Card className="rounded-xl bg-card border border-border/60 shadow-none">
          <CardHeader
            className="cursor-pointer select-none"
            onClick={() => setShowTesterAccess((prev) => !prev)}
          >
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-1">
                <CardTitle className="text-[15px] font-medium">Internal Tester Access</CardTitle>
                <CardDescription>
                  Grant or revoke an account&apos;s ability to see internal-only trainers.
                </CardDescription>
              </div>
              <ChevronDown
                className={`h-4 w-4 text-muted-foreground transition-transform ${showTesterAccess ? 'rotate-180' : ''}`}
              />
            </div>
          </CardHeader>
          {showTesterAccess && (
            <CardContent>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1 space-y-1">
                  <label htmlFor="tester-email" className="text-sm font-normal">
                    Account email
                  </label>
                  <Input
                    id="tester-email"
                    value={testerEmail}
                    onChange={(e) => {
                      setTesterEmail(e.target.value);
                      setTesterAccessStatus(null);
                    }}
                    placeholder="user@example.com"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={testerCanViewInternal}
                    onCheckedChange={setTesterCanViewInternal}
                  />
                  <span className="text-sm text-muted-foreground">
                    {testerCanViewInternal
                      ? 'Can view internal trainers'
                      : 'No access to internal trainers'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {testerAccessStatus && (
                    <span className="text-xs text-muted-foreground">{testerAccessStatus}</span>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full"
                    disabled={!testerEmail.trim() || testerAccessSaving}
                    onClick={handleTesterAccessSubmit}
                  >
                    {testerAccessSaving ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Verified / Featured confirmation dialog */}
      <Dialog
        open={!!pendingToggle}
        onOpenChange={(open) => {
          if (!open && !confirming) closeToggleDialog();
        }}
      >
        <DialogContent>
          {pendingToggle &&
            (() => {
              const name =
                `${pendingToggle.trainer.first_name} ${pendingToggle.trainer.last_name}`.trim();
              const { kind, next } = pendingToggle;
              const title =
                kind === 'verified'
                  ? next
                    ? 'Verify trainer'
                    : 'Remove verified badge'
                  : next
                    ? 'Feature trainer'
                    : 'Remove from featured';
              const description =
                kind === 'verified'
                  ? next
                    ? `Mark ${name} as verified. A verified badge will appear on their public profile.`
                    : `Remove the verified badge from ${name}'s public profile.`
                  : next
                    ? `Feature ${name} to highlight them in search results and on the marketplace.`
                    : `Remove ${name} from featured listings.`;
              return (
                <DialogHeader>
                  <DialogTitle>{title}</DialogTitle>
                  <DialogDescription>{description}</DialogDescription>
                </DialogHeader>
              );
            })()}
          {confirmError && (
            <p className="text-sm text-error" role="alert">
              {confirmError}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={closeToggleDialog}
              disabled={confirming}
            >
              Cancel
            </Button>
            <Button className="rounded-full" onClick={handleConfirmToggle} disabled={confirming}>
              {confirming && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
