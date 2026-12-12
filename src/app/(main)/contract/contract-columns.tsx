'use client';

import { ColumnDef } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
  ArrowUpDown,
  Check,
  X,
  Ban,
  Clock,
  Undo2,
  RefreshCw,
  CalendarClock,
  Infinity as InfinityIcon,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { StatusBadge } from '@/components/ui/status-badge';
import { daysUntilDate, formatDate } from '@/lib/date-utils';
import type { AccountType } from '@/lib/account-utils';
import {
  contractDateSortValue,
  contractEndSortValue,
  isOngoingContract,
} from '@/lib/contract-duration';

const DATE_FMT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };

/** The renewal that continues a contract, while it waits for an answer or for its start. */
export type ContractRenewal = {
  id: string;
  /** 'pending' (waiting for an answer) or 'scheduled' (accepted, starts when this one ends). */
  contract_status: string;
  /** DD-MM-YYYY, or '' for an ongoing renewal. */
  end_date: string;
  is_ongoing?: boolean;
};

export type Contract = {
  id: string;
  client_id: string;
  trainer_id: string;
  start_date: string;
  /** DD-MM-YYYY, or '' for an ongoing contract. */
  end_date: string;
  /** True when the contract has no end date (runs until one side ends it). */
  is_ongoing?: boolean;
  contract_status: string;
  initiated_by: 'client' | 'trainer';
  /** Set on a renewal request: the contract it continues. */
  renewed_from_id?: string | null;
  /** Set on a running contract that has a pending or scheduled renewal. */
  renewal?: ContractRenewal | null;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  // For trainers - they see client info
  client?: {
    id: string;
    first_name: string;
    last_name: string;
    sex: string;
    weight_in_grams: number;
    height_in_millimeters: number;
    date_of_birth: string;
    assets: any[];
  };
  // For clients - they see trainer info
  trainer?: {
    id: string;
    first_name: string;
    last_name: string;
    sex: string;
    date_of_birth: string;
    assets: any[];
  };
};

type Person = {
  id: string;
  first_name: string;
  last_name: string;
  sex: string;
  weight_in_grams?: number;
  height_in_millimeters?: number;
  date_of_birth: string;
  assets: any[];
};

export const getColumns = (
  t: ReturnType<typeof import('next-intl').useTranslations>,
  accountType: AccountType,
  locale: string = 'en',
  onPersonClick?: (person: Person) => void,
  onAccept?: (id: string) => void,
  onReject?: (id: string) => void,
  /** Ends an active contract; `withRenewal` is true when that also cancels its upcoming renewal. */
  onCancel?: (id: string, withRenewal: boolean) => void,
  onWithdraw?: (id: string) => void,
  onRenew?: (contract: Contract) => void,
  /** Renewals on the loaded page, by the id of the contract they continue. */
  renewalsOnPage: ReadonlyMap<string, ContractRenewal> = new Map(),
  /** Trainer only: set, move or remove the end of an active contract. */
  onChangeEndDate?: (contract: Contract) => void,
  /** Cancels an upcoming (scheduled) renewal; the current contract keeps running. */
  onCancelRenewal?: (id: string) => void,
): ColumnDef<Contract>[] => [
  {
    id: 'person',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {accountType === 'athlete' ? t('Trainer') : t('Client')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const client = row.original.client;
      const trainer = row.original.trainer;
      const person = client || trainer;

      if (!person) return '-';

      return (
        <button
          onClick={() => onPersonClick?.(person)}
          className="text-primary hover:text-primary/90 hover:underline cursor-pointer font-normal transition-colors"
        >
          {person.first_name} {person.last_name}
        </button>
      );
    },
    sortingFn: (rowA, rowB) => {
      const personA = rowA.original.client || rowA.original.trainer;
      const personB = rowB.original.client || rowB.original.trainer;
      const nameA = personA ? `${personA.first_name} ${personA.last_name}` : '';
      const nameB = personB ? `${personB.first_name} ${personB.last_name}` : '';
      return nameA.localeCompare(nameB);
    },
  },

  {
    accessorKey: 'start_date',
    meta: { className: 'hidden md:table-cell' },
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('StartDate')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => formatDate(row.original.start_date, locale, DATE_FMT),
    sortingFn: (a, b) =>
      contractDateSortValue(a.original.start_date) - contractDateSortValue(b.original.start_date),
  },

  {
    accessorKey: 'end_date',
    meta: { className: 'hidden sm:table-cell' },
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('EndDate')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      if (isOngoingContract(row.original)) {
        return (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <InfinityIcon className="h-3.5 w-3.5" aria-hidden />
            {t('ongoing')}
          </span>
        );
      }
      const dateStr = row.original.end_date;
      const isActive = row.original.contract_status?.toLowerCase() === 'active';
      const daysLeft = daysUntilDate(dateStr);
      const expiringSoon = isActive && daysLeft !== null && daysLeft >= 0 && daysLeft <= 30;
      const expired = isActive && daysLeft !== null && daysLeft < 0;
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
    },
    sortingFn: (a, b) =>
      contractEndSortValue(a.original.end_date) - contractEndSortValue(b.original.end_date),
  },

  {
    accessorKey: 'contract_status',
    header: ({ column }) => {
      return (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('Status')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      );
    },
    cell: ({ row }) => {
      const status = row.original.contract_status?.toLowerCase();
      if (!status) return '-';
      return (
        <div className="flex items-center justify-center gap-1.5">
          <StatusBadge status={status} size="sm" />
          {row.original.renewed_from_id && (
            <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">
              {t('renewal_tag')}
            </span>
          )}
        </div>
      );
    },
  },

  {
    id: 'actions',
    header: () => <div className="flex items-center justify-center">{t('Actions')}</div>,
    enableHiding: false,
    cell: ({ row }) => {
      const contract = row.original;
      const status = contract.contract_status?.toLowerCase();
      const canRespond =
        status === 'pending' &&
        ((contract.initiated_by === 'client' && accountType === 'trainer') ||
          (contract.initiated_by === 'trainer' && accountType === 'athlete'));
      const isWaitingOnOther =
        status === 'pending' &&
        ((contract.initiated_by === 'trainer' && accountType === 'trainer') ||
          (contract.initiated_by === 'client' && accountType === 'athlete'));
      const waitingMessageKey =
        accountType === 'trainer'
          ? 'waiting_for_client_confirmation'
          : 'waiting_for_trainer_confirmation';
      // The backend sends `renewal`; a renewal row on the same page covers older responses.
      const renewal = contract.renewal ?? renewalsOnPage.get(contract.id);
      const renewalStatus = renewal?.contract_status?.toLowerCase();
      const renewalPending = renewalStatus === 'pending';
      const renewalScheduled = renewalStatus === 'scheduled';
      const hasRenewal = renewalPending || renewalScheduled;
      const canRenew = status === 'active' && !isOngoingContract(contract) && !hasRenewal;
      const canChangeEnd =
        status === 'active' && accountType === 'trainer' && !hasRenewal && !!onChangeEndDate;

      return (
        <div className="flex items-center justify-center gap-2">
          {isWaitingOnOther && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{t(waitingMessageKey)}</span>
            </div>
          )}
          {isWaitingOnOther && onWithdraw && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onWithdraw(contract.id)}
                  className="text-muted-foreground hover:text-foreground"
                  aria-label={t('Withdraw')}
                >
                  <Undo2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('Withdraw')}</p>
              </TooltipContent>
            </Tooltip>
          )}
          {canRespond && (
            <>
              {onAccept && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('Accept')}
                      onClick={() => onAccept(contract.id)}
                      className="text-success hover:text-success"
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('Accept')}</p>
                  </TooltipContent>
                </Tooltip>
              )}
              {onReject && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={t('Reject')}
                      onClick={() => onReject(contract.id)}
                      className="text-error hover:text-error"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('Reject')}</p>
                  </TooltipContent>
                </Tooltip>
              )}
            </>
          )}
          {status === 'active' && renewalPending && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              <span>{t('renewal_pending')}</span>
            </div>
          )}
          {status === 'active' && renewalScheduled && renewal && (
            <div className="flex items-center gap-1.5 text-xs text-info">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {isOngoingContract(renewal)
                  ? t('renewal_scheduled_ongoing')
                  : t('renewal_scheduled', { date: formatDate(renewal.end_date, locale) })}
              </span>
            </div>
          )}
          {status === 'scheduled' && (
            <div className="flex items-center gap-1.5 text-xs text-info">
              <CalendarClock className="h-3.5 w-3.5" />
              <span>{t('starts_on', { date: formatDate(contract.start_date, locale) })}</span>
            </div>
          )}
          {status === 'scheduled' && onCancelRenewal && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancelRenewal(contract.id)}
                  className="text-warning hover:text-warning"
                  aria-label={t('cancel_renewal')}
                >
                  <Ban className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('cancel_renewal')}</p>
              </TooltipContent>
            </Tooltip>
          )}
          {canRenew && onRenew && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRenew(contract)}
                  className="text-primary hover:text-primary"
                  aria-label={t('Renew')}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('Renew')}</p>
              </TooltipContent>
            </Tooltip>
          )}
          {canChangeEnd && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onChangeEndDate?.(contract)}
                  className="text-primary hover:text-primary"
                  aria-label={t('change_end_date')}
                >
                  <CalendarClock className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('change_end_date')}</p>
              </TooltipContent>
            </Tooltip>
          )}
          {status === 'active' && onCancel && (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onCancel(contract.id, renewalScheduled)}
                  className="text-warning hover:text-warning"
                  aria-label={t('end_contract')}
                >
                  <Ban className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('end_contract')}</p>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      );
    },
  },
];
