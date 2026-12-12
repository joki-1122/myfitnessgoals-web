'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { ArrowUpDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { calculateAge, daysUntilDate, formatDate, formatRelativeTime } from '@/lib/date-utils';
import { cn } from '@/lib/utils';
import {
  contractDateSortValue,
  contractEndSortValue,
  isOngoingContract,
} from '@/lib/contract-duration';

export type Client = {
  id: string;
  client_id: string;
  trainer_id: string;
  start_date: string;
  /** DD-MM-YYYY, or '' for an ongoing contract. */
  end_date: string;
  is_ongoing?: boolean;
  contract_status: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  client?: {
    id: string;
    first_name: string;
    last_name: string;
    sex: string;
    weight_in_grams: number;
    height_in_millimeters: number;
    date_of_birth: string;
    /** ISO-8601 UTC. Present only in trainer context (omitted for client-self and mobile sync). */
    last_active_at?: string;
    assets: any[];
  };
};

export type AdherenceInfo = { adherence_rate: number | null; missed_sessions: number };

function AdherenceBadge({
  info,
  t,
}: {
  info: AdherenceInfo | undefined;
  t: ReturnType<typeof import('next-intl').useTranslations>;
}) {
  if (!info || info.adherence_rate === null) {
    return <span className="text-muted-foreground text-sm">—</span>;
  }

  const rate = info.adherence_rate;
  const isOnTrack = rate >= 80;
  const isLow = rate >= 60 && rate < 80;

  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
          isOnTrack && 'bg-success/10 text-success',
          isLow && 'bg-warning/10 text-warning',
          !isOnTrack && !isLow && 'bg-error/10 text-error',
        )}
      >
        {rate}%{' '}
        {isOnTrack ? t('adherence_on_track') : isLow ? t('adherence_low') : t('adherence_at_risk')}
      </span>
      {info.missed_sessions > 0 && (
        <span className="text-xs text-muted-foreground">
          {t('adherence_missed', { count: info.missed_sessions })}
        </span>
      )}
    </div>
  );
}

const DATE_FMT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

function ExpiryCell({
  dateStr,
  locale,
  t,
}: {
  dateStr: string;
  locale: string;
  t: ReturnType<typeof import('next-intl').useTranslations>;
}) {
  const daysLeft = daysUntilDate(dateStr);
  const expiringSoon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 30;
  const expired = daysLeft !== null && daysLeft < 0;
  return (
    <div className="flex items-center justify-center gap-2">
      <span>{formatDate(dateStr, locale, DATE_FMT)}</span>
      {expiringSoon && (
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-warning/10 text-warning">
          {t('expiry_days_left', { count: daysLeft })}
        </span>
      )}
      {expired && (
        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-error/10 text-error">
          {t('expiry_expired')}
        </span>
      )}
    </div>
  );
}

export const getColumns = (
  t: ReturnType<typeof import('next-intl').useTranslations>,
  locale: string = 'en',
  adherenceMap: Map<string, AdherenceInfo> = new Map(),
): ColumnDef<Client>[] => [
  {
    id: 'client_name',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('ClientName')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const client = row.original.client;

      if (!client) return '-';

      return (
        <Link
          href={`/trainer/${row.original.client_id}`}
          className="group inline-flex items-center gap-1 text-primary font-normal transition-colors hover:text-primary/90 hover:underline"
          aria-label={t('ViewClientDetails', {
            name: `${client.first_name} ${client.last_name}`,
          })}
        >
          {client.first_name} {client.last_name}
          <ChevronRight className="h-4 w-4 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
        </Link>
      );
    },
    sortingFn: (rowA, rowB) => {
      const clientA = rowA.original.client;
      const clientB = rowB.original.client;
      const nameA = clientA ? `${clientA.first_name} ${clientA.last_name}` : '';
      const nameB = clientB ? `${clientB.first_name} ${clientB.last_name}` : '';
      return nameA.localeCompare(nameB);
    },
  },

  {
    id: 'gender',
    meta: { className: 'hidden lg:table-cell' },
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('Gender')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const client = row.original.client;
      if (!client || !client.sex) return '-';
      const sex = client.sex.toLowerCase();
      if (sex === 'f' || sex === 'female') return t('sex_female');
      if (sex === 'm' || sex === 'male') return t('sex_male');
      return client.sex;
    },
    sortingFn: (rowA, rowB) => {
      const sexA = rowA.original.client?.sex || '';
      const sexB = rowB.original.client?.sex || '';
      return sexA.localeCompare(sexB);
    },
  },

  {
    id: 'age',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('Age')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const client = row.original.client;
      if (!client) return '-';
      const age = calculateAge(client.date_of_birth);
      return age !== '-' ? `${age} ${t('years')}` : '-';
    },
    sortingFn: (rowA, rowB) => {
      const ageA = calculateAge(rowA.original.client?.date_of_birth || '');
      const ageB = calculateAge(rowB.original.client?.date_of_birth || '');
      if (ageA === '-') return 1;
      if (ageB === '-') return -1;
      return Number(ageA) - Number(ageB);
    },
  },

  {
    id: 'start_date',
    meta: { className: 'hidden lg:table-cell' },
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        {t('StartDate')}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => formatDate(row.original.start_date, locale, DATE_FMT),
    sortingFn: (rowA, rowB) =>
      contractDateSortValue(rowA.original.start_date) -
      contractDateSortValue(rowB.original.start_date),
  },

  {
    id: 'end_date',
    meta: { className: 'hidden sm:table-cell' },
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        {t('EndDate')}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) =>
      isOngoingContract(row.original) ? (
        <span className="text-muted-foreground">{t('ongoing')}</span>
      ) : (
        <ExpiryCell dateStr={row.original.end_date} locale={locale} t={t} />
      ),
    sortingFn: (rowA, rowB) =>
      contractEndSortValue(rowA.original.end_date) - contractEndSortValue(rowB.original.end_date),
  },

  {
    id: 'adherence',
    meta: { className: 'hidden lg:table-cell' },
    header: ({ column }) => (
      <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}>
        {t('Adherence')}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => {
      const info = adherenceMap.get(row.original.client_id);
      return <AdherenceBadge info={info} t={t} />;
    },
    sortingFn: (rowA, rowB) => {
      const a = adherenceMap.get(rowA.original.client_id)?.adherence_rate ?? -1;
      const b = adherenceMap.get(rowB.original.client_id)?.adherence_rate ?? -1;
      return a - b;
    },
  },

  {
    id: 'last_active',
    meta: { className: 'hidden md:table-cell' },
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('LastActive')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      return formatRelativeTime(row.original.client?.last_active_at, locale) ?? '-';
    },
    sortingFn: (rowA, rowB) => {
      const timeA = new Date(rowA.original.client?.last_active_at || 0).getTime();
      const timeB = new Date(rowB.original.client?.last_active_at || 0).getTime();
      return timeA - timeB;
    },
  },
];
