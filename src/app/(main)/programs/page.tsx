'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Program } from '@/models/program';
import { getPrograms, deleteProgram, duplicateProgram } from '@/lib/services';
import { getPageNumbers } from '@/lib/pagination';
import { Button } from '@/components/ui/button';
import { Plus, Loader2, CalendarDays, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppDataTable } from '@/components/app-data-table';
import { getColumns } from './program-columns';
import { SearchInput } from '@/components/search-input';
import { PageHeader } from '@/components/page-header';
import { containerVariants, itemVariants } from '@/lib/animations';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from '@/components/ui/pagination';
import { ConfirmDialog } from '@/components/app-confirm-dialog';
import { AssignProgramDialog } from '@/components/assign-program-dialog';

export default function ProgramsPage() {
  const t = useTranslations('Programs');
  const tShared = useTranslations();
  const locale = useLocale();
  const router = useRouter();

  const [programs, setPrograms] = useState<Program[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);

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

  const [assignDialog, setAssignDialog] = useState<{
    open: boolean;
    program: Program | null;
  }>({ open: false, program: null });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadPrograms = useCallback(async () => {
    try {
      setIsLoading(true);
      setLoadError(false);
      const response = await getPrograms(locale, page, pageSize, debouncedSearch || undefined);
      const newTotalPages = response.data.total_pages || 1;
      setPrograms(response.data.items || []);
      setTotalPages(newTotalPages);
      setTotalItems(response.data.total_items || 0);
      setPage((p) => Math.min(p, newTotalPages));
    } catch (error) {
      console.error('Failed to load programs:', error);
      toast.error(t('failed_to_load_programs'));
      setPrograms([]);
      setLoadError(true);
    } finally {
      setIsLoading(false);
      setIsInitialLoad(false);
    }
  }, [locale, page, pageSize, debouncedSearch, t]);

  useEffect(() => {
    loadPrograms();
  }, [loadPrograms]);

  const handleDelete = (id: string) => {
    setConfirmDialog({
      open: true,
      title: t('confirm_delete_title'),
      description: t('confirm_delete_description'),
      onConfirm: async () => {
        try {
          await deleteProgram(id, locale);
          toast.success(t('program_deleted_successfully'));
          // Reload so totalPages/page stay consistent after removal
          await loadPrograms();
        } catch (error) {
          console.error('Failed to delete program:', error);
          toast.error(t('failed_to_delete_program'));
        }
      },
    });
  };

  const handleEdit = (id: string) => {
    router.push(`/programs/${id}/edit`);
  };

  const handleAssign = (program: Program) => {
    setAssignDialog({ open: true, program });
  };

  const handleDuplicate = async (program: Program) => {
    try {
      await duplicateProgram(program.id, undefined, locale);
      toast.success(t('program_duplicated'));
      await loadPrograms();
    } catch {
      toast.error(t('failed_to_duplicate'));
    }
  };

  const columns = getColumns(
    t,
    tShared,
    handleDelete,
    handleEdit,
    handleAssign,
    locale,
    handleDuplicate,
  );

  if (isInitialLoad && isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-muted animate-pulse" />
            <Loader2 className="absolute inset-0 m-auto h-8 w-8 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">{t('loading_programs')}</p>
        </div>
      </div>
    );
  }

  if (loadError && programs.length === 0) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4 text-center">
          <AlertCircle className="h-12 w-12 text-destructive/60" />
          <div>
            <p className="text-sm font-medium">{t('failed_to_load_programs')}</p>
          </div>
          <Button variant="outline" onClick={loadPrograms}>
            {t('retry')}
          </Button>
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
          <PageHeader
            icon={CalendarDays}
            title={t('programs')}
            description={t('programs_description')}
            stats={[{ value: totalItems, label: t('total_programs') }]}
          />

          <motion.div variants={itemVariants} className="mb-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <Button
                variant="default"
                className="rounded-full"
                onClick={() => router.push('/programs/create')}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t('create_program')}
              </Button>

              <div className="flex-1">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder={t('search_programs')}
                  className="max-w-xs"
                />
              </div>
            </div>
          </motion.div>

          <motion.div variants={itemVariants} className="flex-1 min-h-0 flex flex-col">
            <div className="rounded-xl bg-card border border-border/60 overflow-hidden flex-1 min-h-0 flex flex-col">
              <AppDataTable
                columns={columns}
                data={programs}
                filterColumnKey="title"
                hideSearch={true}
                externalFilterValue=""
                emptyStateTitle={t('no_programs_yet')}
                emptyStateDescription={t('create_first_program_description')}
                noResultsTitle={t('no_programs_found')}
                noResultsDescription={t('no_programs_found_description')}
                stickyHeader={true}
                fillParent
                enablePagination={false}
                loading={isLoading}
              />
            </div>
          </motion.div>

          {(totalPages > 1 || (!isLoading && totalItems > 0)) && (
            <motion.div variants={itemVariants} className="mt-3">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-card border border-border/60">
                {!isLoading && totalItems > 0 && (
                  <div className="text-sm text-muted-foreground whitespace-nowrap">
                    {t('showing')}{' '}
                    <span className="font-normal text-foreground tabular-nums">
                      {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, totalItems)}
                    </span>{' '}
                    {t('of')}{' '}
                    <span className="font-normal text-foreground tabular-nums">{totalItems}</span>{' '}
                    {t('programs_count')}
                  </div>
                )}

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

        <ConfirmDialog
          open={confirmDialog.open}
          onOpenChangeAction={(open) => setConfirmDialog((prev) => ({ ...prev, open }))}
          onConfirmAction={confirmDialog.onConfirm}
          title={confirmDialog.title}
          description={confirmDialog.description}
          confirmText={tShared('Confirm')}
          cancelText={tShared('Cancel')}
          variant="destructive"
        />

        {assignDialog.program && (
          <AssignProgramDialog
            open={assignDialog.open}
            onOpenChange={(open) => setAssignDialog((prev) => ({ ...prev, open }))}
            program={assignDialog.program}
            onSuccess={() => setAssignDialog((prev) => ({ ...prev, open: false }))}
          />
        )}
      </div>
    </TooltipProvider>
  );
}
