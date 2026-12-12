'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronsUpDown,
  Dumbbell,
  ListOrdered,
  Loader2,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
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
  getAdminActivity,
  getAdminClients,
  getAdminTrainers,
  type AdminActivityFilters,
} from '@/lib/adminServices';
import { toast } from 'sonner';
import type { AdminActivityItem } from '@/models/admin-activity';
import type { ActivityAction, ActivityActorType, ActivityResourceType } from '@/models/activity';
import { getToastErrorMessage, isUnauthorizedError } from '@/lib/errorHandler';
import { cn } from '@/lib/utils';
import {
  PaginationControls,
  TIME_RANGES,
  type TimeRangeValue,
  formatDateTime,
} from './_billing-shared';

const PAGE_SIZE = 20;

const ACTIONS: ActivityAction[] = ['created', 'updated', 'deleted'];
const RESOURCE_TYPES: ActivityResourceType[] = ['workout', 'routine', 'exercise'];

const resourceIconMap: Record<ActivityResourceType, LucideIcon> = {
  workout: Dumbbell,
  routine: ListOrdered,
  exercise: Activity,
};

const actionVerbMap: Record<ActivityAction, string> = {
  created: 'Created',
  updated: 'Updated',
  deleted: 'Deleted',
};

// Action accent — created (positive), updated (info), deleted (destructive).
const actionBadgeMap: Record<ActivityAction, string> = {
  created: 'border-success/30 bg-success/10 text-success',
  updated: 'border-info/30 bg-info/10 text-info',
  deleted: 'border-error/30 bg-error/10 text-error',
};

const actorTypeBadgeMap: Record<ActivityActorType, string> = {
  trainer: 'border-primary/30 bg-primary/10 text-primary',
  client: 'border-border bg-muted text-muted-foreground',
};

interface UserOption {
  id: string;
  name: string;
  email: string;
  type: ActivityActorType;
}

// name/email may be "" if the account was hard-deleted (GDPR) — fall back gracefully.
function displayName(name: string, email: string): string {
  return name?.trim() || email?.trim() || 'Deleted account';
}

function initials(name: string, email: string): string {
  const base = name?.trim() || email?.trim() || '?';
  const parts = base.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0]! + parts[1][0]!).toUpperCase();
  return base.slice(0, 2).toUpperCase();
}

// ─── User filter (searches clients + trainers) ──────────────────────────────

function UserFilter({
  token,
  selected,
  onSelect,
  onClear,
}: {
  token: string;
  selected: UserOption | null;
  onSelect: (u: UserOption) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<UserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const [clients, trainers] = await Promise.all([
          getAdminClients(token, 1, 5, q).catch(() => null),
          getAdminTrainers(token, 1, 5, q).catch(() => null),
        ]);
        const trainerOpts: UserOption[] = (trainers?.items ?? []).map((t) => ({
          id: t.id,
          name: `${t.first_name} ${t.last_name}`.trim(),
          email: t.email ?? '',
          type: 'trainer',
        }));
        const clientOpts: UserOption[] = (clients?.items ?? []).map((c) => ({
          id: c.id,
          name: `${c.first_name} ${c.last_name}`.trim(),
          email: c.email,
          type: 'client',
        }));
        setResults([...trainerOpts, ...clientOpts]);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [token],
  );

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const handleInput = (q: string) => {
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 300);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setQuery('');
      setResults([]);
    }
    setOpen(next);
  };

  return (
    <div className="flex items-center gap-1">
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="h-9 w-[240px] justify-between font-normal text-sm"
          >
            {selected ? (
              <span className="flex items-center gap-2 truncate">
                <span className="truncate">{displayName(selected.name, selected.email)}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    'shrink-0 capitalize text-[10px] py-0',
                    actorTypeBadgeMap[selected.type],
                  )}
                >
                  {selected.type}
                </Badge>
              </span>
            ) : (
              <span className="flex items-center gap-2 text-muted-foreground">
                <Search className="h-3.5 w-3.5" />
                Filter by user
              </span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Search clients & trainers…"
              value={query}
              onValueChange={handleInput}
            />
            <CommandList>
              {loading && (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              )}
              {!loading && !query.trim() && (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  Type a name or email to search.
                </div>
              )}
              {!loading && query.trim() && results.length === 0 && (
                <CommandEmpty>No users found.</CommandEmpty>
              )}
              {!loading && results.length > 0 && (
                <CommandGroup>
                  {results.map((u) => (
                    <CommandItem
                      key={`${u.type}-${u.id}`}
                      value={`${u.type}-${u.id}`}
                      onSelect={() => {
                        onSelect(u);
                        handleOpenChange(false);
                      }}
                      className="gap-2 py-2"
                    >
                      <Avatar className="h-7 w-7">
                        <AvatarFallback className="text-[10px]">
                          {initials(u.name, u.email)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm leading-snug">
                          {displayName(u.name, u.email)}
                        </p>
                        {u.email && (
                          <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                        )}
                      </div>
                      <Badge
                        variant="outline"
                        className={cn(
                          'shrink-0 capitalize text-[10px] py-0',
                          actorTypeBadgeMap[u.type],
                        )}
                      >
                        {u.type}
                      </Badge>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {selected && (
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 text-muted-foreground"
          onClick={onClear}
          aria-label="Clear user filter"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}

// ─── Activity tab ────────────────────────────────────────────────────────────

export function AdminActivityTab({
  token,
  tableMaxHeight,
}: {
  token: string;
  tableMaxHeight: string;
}) {
  const [items, setItems] = useState<AdminActivityItem[]>([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [actionFilter, setActionFilter] = useState<ActivityAction | 'all'>('all');
  const [resourceFilter, setResourceFilter] = useState<ActivityResourceType | 'all'>('all');
  const [rangeFilter, setRangeFilter] = useState<TimeRangeValue>('all');
  const [user, setUser] = useState<UserOption | null>(null);

  // Only the most recently issued request may apply its result — guards against
  // out-of-order responses when filters/pages change in quick succession.
  const reqIdRef = useRef(0);

  const loadActivity = useCallback(
    async (p: number) => {
      const reqId = ++reqIdRef.current;
      setLoading(true);
      try {
        const filters: AdminActivityFilters = {};
        if (actionFilter !== 'all') filters.action = actionFilter;
        if (resourceFilter !== 'all') filters.resourceType = resourceFilter;
        // Clients only ever own their own data → filter by subject_id. Trainers are
        // the actor on everything they touch (own library + assigned-client routines)
        // → filter by actor_id. (The owner/subject can itself be a trainer for a
        // trainer's self-owned content, but that's always a self-action.)
        if (user?.type === 'client') filters.subjectId = user.id;
        if (user?.type === 'trainer') filters.actorId = user.id;

        const range = TIME_RANGES.find((r) => r.value === rangeFilter);
        if (range?.ms != null) {
          const now = Date.now();
          filters.toMs = now;
          filters.fromMs = now - range.ms;
        }

        const data = await getAdminActivity(token, p, PAGE_SIZE, filters);
        if (reqId !== reqIdRef.current) return;
        setItems(data.items);
        setTotalItems(data.total_items);
        setTotalPages(data.total_pages);
      } catch (error) {
        if (reqId !== reqIdRef.current) return;
        // 401/403 already trigger a redirect in the admin axios interceptor; only
        // surface other failures so they don't masquerade as an empty result.
        if (!isUnauthorizedError(error)) toast.error(getToastErrorMessage(error));
        setItems([]);
        setTotalItems(0);
        setTotalPages(1);
      } finally {
        if (reqId === reqIdRef.current) setLoading(false);
      }
    },
    [token, actionFilter, resourceFilter, rangeFilter, user],
  );

  useEffect(() => {
    loadActivity(page);
  }, [loadActivity, page]);

  const hasActiveFilters =
    actionFilter !== 'all' || resourceFilter !== 'all' || rangeFilter !== 'all' || user !== null;

  const resetToFirstPage = () => setPage(1);

  return (
    <Card className="rounded-xl bg-card border border-border/60 shadow-none">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle className="text-[15px] font-medium">Activity Tracing</CardTitle>
            <CardDescription>
              Tracks who created, edited, or deleted workouts, routines, and exercises across the
              platform — newest first.
            </CardDescription>
          </div>
          {!loading && (
            <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
              {totalItems.toLocaleString()} {totalItems === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 pt-3">
          <UserFilter
            token={token}
            selected={user}
            onSelect={(u) => {
              setUser(u);
              resetToFirstPage();
            }}
            onClear={() => {
              setUser(null);
              resetToFirstPage();
            }}
          />

          <Select
            value={actionFilter}
            onValueChange={(v) => {
              setActionFilter(v as ActivityAction | 'all');
              resetToFirstPage();
            }}
          >
            <SelectTrigger className="w-36 h-9 text-sm">
              <SelectValue placeholder="All actions" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All actions</SelectItem>
              {ACTIONS.map((a) => (
                <SelectItem key={a} value={a} className="capitalize">
                  {a}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={resourceFilter}
            onValueChange={(v) => {
              setResourceFilter(v as ActivityResourceType | 'all');
              resetToFirstPage();
            }}
          >
            <SelectTrigger className="w-36 h-9 text-sm">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {RESOURCE_TYPES.map((r) => (
                <SelectItem key={r} value={r} className="capitalize">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={rangeFilter}
            onValueChange={(v) => {
              setRangeFilter(v as TimeRangeValue);
              resetToFirstPage();
            }}
          >
            <SelectTrigger className="w-36 h-9 text-sm">
              <SelectValue placeholder="All time" />
            </SelectTrigger>
            <SelectContent>
              {TIME_RANGES.map((r) => (
                <SelectItem key={r.value} value={r.value}>
                  {r.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-9 text-muted-foreground"
              onClick={() => {
                setActionFilter('all');
                setResourceFilter('all');
                setRangeFilter('all');
                setUser(null);
                resetToFirstPage();
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent>
        <Table
          containerClassName="overflow-auto scrollbar-thin rounded-lg border border-border/60"
          style={{ maxHeight: tableMaxHeight, minHeight: '120px' }}
        >
          <TableHeader className="sticky top-0 z-20 bg-secondary border-b border-border">
            <TableRow>
              <TableHead className="text-left w-[24%]">Initiator</TableHead>
              <TableHead className="text-left w-[11%]">Action</TableHead>
              <TableHead className="text-left w-[31%]">Item</TableHead>
              <TableHead className="text-left w-[22%]">Owner</TableHead>
              <TableHead className="text-right w-[12%]">When</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
                      <Activity className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-sm font-medium text-foreground">No activity found</p>
                    <p className="text-xs text-muted-foreground">
                      {hasActiveFilters
                        ? 'Try adjusting or clearing the filters.'
                        : 'Activity will appear here as clients and trainers use the app.'}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              items.map((item) => {
                const Icon = resourceIconMap[item.resource_type] ?? Activity;
                // Client acting on their own data → initiator IS the client; don't
                // repeat the same person in the Client column.
                const isSelf = item.actor.id === item.affected.id;
                return (
                  <TableRow key={item.id} className="align-middle">
                    {/* Initiator */}
                    <TableCell className="text-left">
                      <div className="flex items-center gap-2.5">
                        <Avatar className="h-8 w-8 shrink-0">
                          {item.actor.photo_url && (
                            <AvatarImage
                              src={item.actor.photo_url}
                              alt={displayName(item.actor.name, item.actor.email)}
                            />
                          )}
                          <AvatarFallback className="text-[11px]">
                            {initials(item.actor.name, item.actor.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-sm font-medium text-foreground">
                              {displayName(item.actor.name, item.actor.email)}
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                'shrink-0 capitalize text-[10px] py-0',
                                actorTypeBadgeMap[item.actor.type],
                              )}
                            >
                              {item.actor.type}
                            </Badge>
                          </div>
                          {item.actor.email && (
                            <p className="truncate text-xs text-muted-foreground">
                              {item.actor.email}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Action — created / updated / deleted */}
                    <TableCell className="text-left">
                      <Badge
                        variant="outline"
                        className={cn('shrink-0', actionBadgeMap[item.action])}
                      >
                        {actionVerbMap[item.action]}
                      </Badge>
                    </TableCell>

                    {/* Item — the resource type + its title */}
                    <TableCell className="text-left">
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="shrink-0 text-sm capitalize text-foreground">
                          {item.resource_type}
                        </span>
                        {item.summary && (
                          <span className="truncate text-sm text-muted-foreground">
                            “{item.summary}”
                          </span>
                        )}
                      </div>
                    </TableCell>

                    {/* Client — whose training data the action concerns. When the
                        initiator is that same client, don't repeat them. */}
                    <TableCell className="text-left">
                      {isSelf ? (
                        <span className="text-sm italic text-muted-foreground">Own data</span>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <Avatar className="h-8 w-8 shrink-0">
                            {item.affected.photo_url && (
                              <AvatarImage
                                src={item.affected.photo_url}
                                alt={displayName(item.affected.name, item.affected.email)}
                              />
                            )}
                            <AvatarFallback className="text-[11px]">
                              {initials(item.affected.name, item.affected.email)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate text-sm text-foreground">
                                {displayName(item.affected.name, item.affected.email)}
                              </p>
                              {item.affected.type && (
                                <Badge
                                  variant="outline"
                                  className={cn(
                                    'shrink-0 capitalize text-[10px] py-0',
                                    actorTypeBadgeMap[item.affected.type],
                                  )}
                                >
                                  {item.affected.type}
                                </Badge>
                              )}
                            </div>
                            {item.affected.email && (
                              <p className="truncate text-xs text-muted-foreground">
                                {item.affected.email}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </TableCell>

                    {/* When */}
                    <TableCell className="text-right text-sm text-muted-foreground whitespace-nowrap">
                      {formatDateTime(item.created_at)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          onPageChange={(next) => setPage(next)}
        />
      </CardContent>
    </Card>
  );
}
