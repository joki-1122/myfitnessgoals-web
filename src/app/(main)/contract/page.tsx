'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Contract, ContractRenewal, getColumns } from './contract-columns';
import { AppDataTable } from '@/components/app-data-table';
import {
  getContractsPaginated,
  acceptContract,
  rejectContract,
  cancelContract,
  withdrawContract,
} from '@/lib/services';
import { getPageNumbers } from '@/lib/pagination';
import { useProfile } from '@/context/profile-context';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  Loader2,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Undo2,
  CalendarClock,
} from 'lucide-react';
import { SearchInput } from '@/components/search-input';
import { PageHeader } from '@/components/page-header';
import { containerVariants, itemVariants } from '@/lib/animations';
import { toast } from 'sonner';
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from '@/components/ui/pagination';
import { PersonInfoModal } from './person-info-modal';
import { ConfirmDialog } from '@/components/app-confirm-dialog';
import { AddClientDialog } from '@/app/(main)/trainer/_components/add-client-dialog';
import { InviteClientsDialog } from '@/app/(main)/trainer/_components/invite-clients-dialog';
import { RenewContractDialog } from './renew-contract-dialog';
import { ChangeEndDateDialog } from './change-end-date-dialog';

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

type StatusFilter =
  | 'all'
  | 'pending'
  | 'active'
  | 'scheduled'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'withdrawn';

const statusConfig: Record<StatusFilter, { icon: typeof Clock; color: string; bgColor: string }> = {
  all: { icon: FileText, color: 'text-foreground', bgColor: 'bg-muted' },
  pending: { icon: Clock, color: 'text-warning', bgColor: 'bg-warning/10' },
  active: {
    icon: CheckCircle2,
    color: 'text-success',
    bgColor: 'bg-success/10',
  },
  scheduled: { icon: CalendarClock, color: 'text-info', bgColor: 'bg-info/10' },
  completed: {
    icon: CheckCircle2,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
  },
  cancelled: { icon: Ban, color: 'text-muted-foreground', bgColor: 'bg-muted/50' },
  rejected: { icon: XCircle, color: 'text-destructive', bgColor: 'bg-destructive/10' },
  withdrawn: { icon: Undo2, color: 'text-muted-foreground', bgColor: 'bg-secondary' },
};

export default function ContractPage() {
  const locale = useLocale();
  const t = useTranslations('Contract');
  const tShared = useTranslations();
  const [data, setData] = useState<Contract[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedPerson, setSelectedPerson] = useState<Person | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => void;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: () => {},
  });

  const [renewingContract, setRenewingContract] = useState<Contract | null>(null);
  const [endDateContract, setEndDateContract] = useState<Contract | null>(null);

  const { refreshPendingContracts, accountType } = useProfile();

  const handlePersonClick = (person: Person) => {
    setSelectedPerson(person);
    setIsModalOpen(true);
  };

  const refreshData = async () => {
    const response = await getContractsPaginated(
      locale,
      page,
      pageSize,
      debouncedSearch || undefined,
      statusFilter !== 'all' ? statusFilter : undefined,
    );
    setData(response.data.items);
    setTotalPages(response.data.total_pages);
    setTotalItems(response.data.total_items);
  };

  const handleAccept = (contractId: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_accept_title'),
      description: t('confirm_accept_description'),
      onConfirm: async () => {
        try {
          await acceptContract(contractId, locale);
          toast.success(t('contract_accepted_successfully'));
          await refreshData();
          refreshPendingContracts();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  const handleReject = (contractId: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_reject_title'),
      description: t('confirm_reject_description'),
      onConfirm: async () => {
        try {
          await rejectContract(contractId, locale);
          toast.success(t('contract_rejected_successfully'));
          await refreshData();
          refreshPendingContracts();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  const handleCancel = (contractId: string, withRenewal: boolean) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_end_title'),
      description: withRenewal
        ? t('confirm_end_with_renewal_description')
        : t('confirm_end_description'),
      onConfirm: async () => {
        try {
          await cancelContract(contractId, locale);
          toast.success(t('contract_ended_successfully'));
          await refreshData();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  // Cancels only the upcoming renewal; the current contract runs to its end date.
  const handleCancelRenewal = (contractId: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_cancel_renewal_title'),
      description: t('confirm_cancel_renewal_description'),
      onConfirm: async () => {
        try {
          await cancelContract(contractId, locale);
          toast.success(t('renewal_cancelled_successfully'));
          await refreshData();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  const handleWithdraw = (contractId: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_withdraw_title'),
      description: t('confirm_withdraw_description'),
      onConfirm: async () => {
        try {
          await withdrawContract(contractId, locale);
          toast.success(t('contract_withdrawn_successfully'));
          await refreshData();
          refreshPendingContracts();
        } catch (error) {
          toast.error(getToastErrorMessage(error));
        }
      },
    });
  };

  // Pending or scheduled renewals on this page, by the contract they continue. The
  // backend also sends `renewal` on each contract; this covers responses without it.
  const renewalsOnPage = new Map<string, ContractRenewal>(
    data
      .filter((c) => {
        const s = c.contract_status?.toLowerCase();
        return c.renewed_from_id && (s === 'pending' || s === 'scheduled');
      })
      .map((c) => [
        c.renewed_from_id as string,
        {
          id: c.id,
          contract_status: c.contract_status,
          end_date: c.end_date,
          is_ongoing: c.is_ongoing,
        },
      ]),
  );

  const columns = getColumns(
    t,
    accountType,
    locale,
    handlePersonClick,
    handleAccept,
    handleReject,
    handleCancel,
    handleWithdraw,
    setRenewingContract,
    renewalsOnPage,
    setEndDateContract,
    handleCancelRenewal,
  );

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to page 1 when status filter changes
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  // Fetch data when page, pageSize, debouncedSearch, or statusFilter changes
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await getContractsPaginated(
          locale,
          page,
          pageSize,
          debouncedSearch || undefined,
          statusFilter !== 'all' ? statusFilter : undefined,
        );
        setData(response.data.items);
        setTotalPages(response.data.total_pages);
        setTotalItems(response.data.total_items);
      } catch (err) {
        toast.error(getToastErrorMessage(err));
        setData([]);
      } finally {
        setIsLoading(false);
        setIsInitialLoad(false);
      }
    };

    fetchData();
  }, [locale, page, pageSize, debouncedSearch, statusFilter]);

  if (isInitialLoad && isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-muted animate-pulse" />
            <Loader2 className="absolute inset-0 m-auto h-8 w-8 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">{t('loading_contracts')}</p>
        </div>
      </div>
    );
  }

  const statusFilters: StatusFilter[] = [
    'all',
    'pending',
    'active',
    'scheduled',
    'completed',
    'cancelled',
    'rejected',
    'withdrawn',
  ];

  return (
    <TooltipProvider>
      <div className="h-full bg-background">
        <motion.div
          className="relative z-10 container mx-auto pt-2 pb-3 px-4 lg:px-6 h-full flex flex-col"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Header Section */}
          <PageHeader
            icon={FileText}
            title={t('contracts_title')}
            description={t('contracts_description')}
            stats={[{ value: totalItems, label: t('total_contracts') }]}
          />

          {/* Search Bar */}
          <motion.div variants={itemVariants} className="mb-4">
            <div className="flex items-center gap-3">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder={t('search_contracts')}
                className="max-w-xs flex-1"
              />
              {accountType === 'trainer' && <InviteClientsDialog />}
              {accountType === 'trainer' && (
                <AddClientDialog
                  onSuccess={() => {
                    setPage(1);
                    setDebouncedSearch('');
                    refreshData();
                  }}
                />
              )}
            </div>
          </motion.div>

          {/* Status Filter Tabs */}
          <motion.div variants={itemVariants} className="mb-4">
            <div className="flex flex-wrap gap-2">
              {statusFilters.map((status) => {
                const config = statusConfig[status];
                const StatusIcon = config.icon;
                const isActive = statusFilter === status;

                return (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`
                      flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-normal transition-colors
                      ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40'
                      }
                    `}
                  >
                    <StatusIcon className="w-4 h-4" />
                    <span>{t(status)}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Table Section */}
          <motion.div variants={itemVariants} className="flex-1 min-h-0 flex flex-col">
            <div className="rounded-xl bg-card border border-border/60 overflow-hidden flex-1 min-h-0 flex flex-col">
              <AppDataTable
                columns={columns}
                data={data}
                filterColumnKey="person"
                hideSearch={true}
                externalFilterValue=""
                emptyStateTitle={searchQuery ? t('no_contracts_found') : t('no_contracts')}
                emptyStateDescription={
                  searchQuery ? t('no_contracts_found_description') : t('no_contracts_description')
                }
                noResultsTitle={t('no_contracts_found')}
                noResultsDescription={t('no_contracts_found_description')}
                stickyHeader={true}
                fillParent
                enablePagination={false}
                loading={isLoading}
              />
            </div>
          </motion.div>

          {/* Pagination Section */}
          {(totalPages > 1 || (!isLoading && totalItems > 0)) && (
            <motion.div variants={itemVariants} className="mt-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-card border border-border/60">
                {/* Results count */}
                {!isLoading && totalItems > 0 && (
                  <div className="text-sm text-muted-foreground whitespace-nowrap">
                    {t('showing')}{' '}
                    <span className="font-normal text-foreground tabular-nums">
                      {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalItems)}
                    </span>{' '}
                    {t('of')}{' '}
                    <span className="font-normal text-foreground tabular-nums">{totalItems}</span>{' '}
                    {t('contracts')}
                  </div>
                )}

                {/* Pagination */}
                {totalPages > 1 && (
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          onClick={() => {
                            if (page > 1) setPage(page - 1);
                          }}
                          disabled={page === 1}
                          className={`rounded-full ${page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer hover:bg-muted'}`}
                        >
                          {tShared('Previous')}
                        </PaginationPrevious>
                      </PaginationItem>

                      {getPageNumbers(page, totalPages).map((pageNum, idx) =>
                        pageNum === 'ellipsis' ? (
                          <PaginationItem key={`ellipsis-${idx}`}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={pageNum}>
                            <PaginationLink
                              onClick={() => setPage(pageNum as number)}
                              isActive={pageNum === page}
                              className={`rounded-full cursor-pointer ${pageNum === page ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'hover:bg-muted'}`}
                            >
                              {pageNum}
                            </PaginationLink>
                          </PaginationItem>
                        ),
                      )}

                      <PaginationItem>
                        <PaginationNext
                          onClick={() => {
                            if (page < totalPages) setPage(page + 1);
                          }}
                          disabled={page === totalPages}
                          className={`rounded-full ${page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer hover:bg-muted'}`}
                        >
                          {tShared('Next')}
                        </PaginationNext>
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
              </div>
            </motion.div>
          )}
        </motion.div>

        {/* Person Info Modal */}
        <PersonInfoModal person={selectedPerson} open={isModalOpen} onOpenChange={setIsModalOpen} />

        <ChangeEndDateDialog
          contract={endDateContract}
          personName={
            endDateContract?.client
              ? `${endDateContract.client.first_name} ${endDateContract.client.last_name}`
              : undefined
          }
          onOpenChange={(open) => {
            if (!open) setEndDateContract(null);
          }}
          onChanged={refreshData}
        />

        <RenewContractDialog
          contract={renewingContract}
          onOpenChange={(open) => {
            if (!open) setRenewingContract(null);
          }}
          onRenewed={async () => {
            await refreshData();
            refreshPendingContracts();
          }}
        />

        {/* Confirm Dialog */}
        <ConfirmDialog
          open={confirmDialog.open}
          onOpenChangeAction={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
          onConfirmAction={confirmDialog.onConfirm}
          title={confirmDialog.title}
          description={confirmDialog.description}
          confirmText={t('Confirm')}
          cancelText={tShared('Cancel')}
          variant="default"
        />
      </div>
    </TooltipProvider>
  );
}
