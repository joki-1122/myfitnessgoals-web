'use client';

import { ArrowDown, ArrowDownUp, ArrowUp } from 'lucide-react';

import type { LastActiveSort } from '@/lib/adminServices';

/**
 * Next state in the "Last active" sort cycle:
 * off (newest signup first) → most recently active first → most dormant first → off.
 *
 * The first click lands on 'last_active_desc' (most recently active first)
 * because that's what admins almost always want — see the most recently active
 * people at the top. A second click reverses to oldest-active first.
 */
export function nextLastActiveSort(
  current: LastActiveSort | undefined,
): LastActiveSort | undefined {
  if (current === undefined) return 'last_active_desc';
  if (current === 'last_active_desc') return 'last_active';
  return undefined;
}

/**
 * Shared "Last active" column header for the admin clients/trainers tables.
 * Shows a directional arrow for the active sort state and a muted ⇅ when the
 * table is in its default (newest signup first) order.
 */
export function LastActiveSortHeader({
  sort,
  onToggle,
}: {
  sort: LastActiveSort | undefined;
  onToggle: () => void;
}) {
  const title =
    sort === 'last_active_desc'
      ? 'Sorted: most recently active first — click for most dormant first'
      : sort === 'last_active'
        ? 'Sorted: most dormant first — click to clear sorting'
        : 'Sort by most recently active first';

  return (
    <button
      type="button"
      onClick={onToggle}
      title={title}
      className={`inline-flex items-center gap-1 hover:text-foreground transition-colors ${
        sort ? 'text-foreground' : ''
      }`}
    >
      Last active
      {sort === 'last_active' ? (
        <ArrowUp className="h-3 w-3" />
      ) : sort === 'last_active_desc' ? (
        <ArrowDown className="h-3 w-3" />
      ) : (
        <ArrowDownUp className="h-3 w-3 opacity-50" />
      )}
    </button>
  );
}
