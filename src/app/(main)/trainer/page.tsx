'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Client, AdherenceInfo, getColumns } from './clients-columns';
import { AppDataTable } from '@/components/app-data-table';
import { getContractsPaginated, getDashboard } from '@/lib/services';
import { getPageNumbers } from '@/lib/pagination';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Loader2, Users } from 'lucide-react';
import { SearchInput } from '@/components/search-input';
import { PageHeader } from '@/components/page-header';
import { InviteClientsDialog } from './_components/invite-clients-dialog';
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

export default function TrainerPage() {
  const locale = useLocale();
  const t = useTranslations('Trainer');
  const tShared = useTranslations();
  const [data, setData] = useState<Client[]>([]);
  const [adherenceMap, setAdherenceMap] = useState<Map<string, AdherenceInfo>>(new Map());
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

  const columns = getColumns(t, locale, adherenceMap);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch adherence data once on mount — dashboard call is independent of pagination
  useEffect(() => {
    getDashboard(locale)
      .then((res) => {
        const map = new Map<string, AdherenceInfo>();
        for (const c of res.data.clients ?? []) {
          map.set(c.id, {
            adherence_rate: c.adherence_rate ?? null,
            missed_sessions: c.missed_sessions ?? 0,
          });
        }
        setAdherenceMap(map);
      })
      .catch(() => {
        // Non-fatal — table renders fine without adherence data
      });
  }, [locale]);

  // Fetch contracts when page, pageSize, or debouncedSearch changes
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const response = await getContractsPaginated(
          locale,
          page,
          pageSize,
          debouncedSearch || undefined,
          'active',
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
  }, [locale, page, pageSize, debouncedSearch]);

  if (isInitialLoad && isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-muted animate-pulse" />
            <Loader2 className="absolute inset-0 m-auto h-8 w-8 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">{t('loading_clients')}</p>
        </div>
      </div>
    );
  }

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
            icon={Users}
            title={t('my_clients_title')}
            description={t('my_clients_description')}
            stats={[{ value: totalItems, label: t('active_contracts') }]}
          />

          {/* Action Bar */}
          <motion.div variants={itemVariants} className="mb-4 flex items-center gap-3">
            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={t('search_clients')}
              className="max-w-xs flex-1"
            />
            <InviteClientsDialog />
          </motion.div>

          {/* Table Section */}
          <motion.div variants={itemVariants} className="flex-1 min-h-0 flex flex-col">
            <div className="rounded-xl bg-card border border-border/60 overflow-hidden flex-1 min-h-0 flex flex-col">
              <AppDataTable
                columns={columns}
                data={data}
                filterColumnKey="client_name"
                hideSearch={true}
                externalFilterValue=""
                emptyStateTitle={searchQuery ? t('no_clients_found') : t('no_clients')}
                emptyStateDescription={
                  searchQuery ? t('no_clients_found_description') : t('no_clients_description')
                }
                noResultsTitle={t('no_clients_found')}
                noResultsDescription={t('no_clients_found_description')}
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
      </div>
    </TooltipProvider>
  );
}
