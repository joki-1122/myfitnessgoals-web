'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { getColumns } from './exercise-columns';
import { AppDataTable } from '@/components/app-data-table';
import { createExercise, deleteExercise, getExercises, updateExercise } from '@/lib/services';
import { getPageNumbers } from '@/lib/pagination';
import { ExerciseDialog } from '@/components/app-dialog';
import {
  CreateExercise,
  Exercise,
  ExerciseEditor,
} from '@/components/exercise/app-exercise-editor';
import type { ExerciseTemplate } from '@/models/exercise';
import { toast } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Button } from '@/components/ui/button';
import { Plus, Dumbbell } from 'lucide-react';
import { SearchInput } from '@/components/search-input';
import { PageHeader } from '@/components/page-header';
import { containerVariants, itemVariants } from '@/lib/animations';
import { getErrorMessage } from '@/lib/errorHandler';
import { Loader2 } from 'lucide-react';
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
import { ExerciseTemplateInfoModal } from '@/components/exercise/exercise-template-info-modal';
import { ExerciseModality, MuscleGroup, Equipment } from '@/constants/enums';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function ExercisePage() {
  const locale = useLocale();
  const t = useTranslations('Exercise');
  const tShared = useTranslations();
  const [data, setData] = useState<ExerciseTemplate[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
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

  const [ownerFilter, setOwnerFilter] = useState<'all' | 'mine' | 'system'>('all');
  const [muscleFilter, setMuscleFilter] = useState('all');
  const [equipmentFilter, setEquipmentFilter] = useState('all');
  const [infoTemplate, setInfoTemplate] = useState<ExerciseTemplate | null>(null);

  const toFormExercise = (e: ExerciseTemplate): Exercise => ({
    id: e.id,
    name: e.name,
    description: e.description,
    link: e.link ?? '',
    modality: e.modality,
    primary_muscle_groups: e.primary_muscle_groups,
    secondary_muscle_groups: e.secondary_muscle_groups,
    equipments: e.equipments,
  });

  const handleDelete = (id: string | undefined) => {
    if (id === undefined) return;

    setConfirmDialog({
      open: true,
      title: t('confirm_delete_title'),
      description: t('confirm_delete_description'),
      onConfirm: async () => {
        try {
          await deleteExercise(id, locale);
          setData((prev) => prev.filter((e) => e.id !== id));
          toast.success(t('exercise_deleted_successfully'));
        } catch (e) {
          console.error('Failed to delete exercise', e);
          toast.error(t('failed_to_delete_exercise'));
        }
      },
    });
  };

  const handleEdit = async (exercise: ExerciseTemplate) => {
    setEditingExercise(toFormExercise(exercise));
    setIsDialogOpen(true);
  };

  const handleCopy = (template: ExerciseTemplate) => {
    setExercise({
      name: template.name,
      description: template.description,
      link: template.link ?? '',
      modality: template.modality,
      primary_muscle_groups: template.primary_muscle_groups,
      secondary_muscle_groups: template.secondary_muscle_groups,
      equipments: template.equipments,
    });
    setIsCopyMode(true);
    setIsDialogOpen(true);
  };

  const columns = getColumns(t, tShared, handleDelete, handleEdit, handleCopy, setInfoTemplate);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setPage(1);
  }, [ownerFilter, muscleFilter, equipmentFilter]);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await getExercises(
        locale,
        page,
        pageSize,
        debouncedSearch || undefined,
        ownerFilter === 'mine' ? true : ownerFilter === 'system' ? false : undefined,
        muscleFilter !== 'all' ? muscleFilter : undefined,
        equipmentFilter !== 'all' ? equipmentFilter : undefined,
      );

      setData(response.data.items || []);
      setTotalPages(response.data.total_pages || 1);
      setTotalItems(response.data.total_items || 0);
    } catch (err) {
      console.error('Failed to fetch exercises', err);
      setData([]);
    } finally {
      setIsLoading(false);
      setIsInitialLoad(false);
    }
  }, [locale, page, pageSize, debouncedSearch, ownerFilter, muscleFilter, equipmentFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const defaultExercise: CreateExercise = {
    name: '',
    description: '',
    link: '',
    modality: ExerciseModality.WeightAndReps,
    primary_muscle_groups: [],
    secondary_muscle_groups: [],
    equipments: [],
  };

  const [exercise, setExercise] = useState<CreateExercise>(defaultExercise);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [isCopyMode, setIsCopyMode] = useState(false);

  const handleSubmit = async (data: CreateExercise) => {
    try {
      if (editingExercise && editingExercise.id) {
        await updateExercise({ id: editingExercise.id, ...data }, locale);
        toast(tShared('Success'), { description: t('Exercise updated successfully') });
      } else {
        await createExercise(data, locale);
        toast(tShared('Success'), { description: t('Exercise created successfully') });
      }
      await fetchData();
      setIsDialogOpen(false);
      setEditingExercise(null);
      setExercise(defaultExercise);
    } catch (e) {
      console.error('Failed to save', e);
      const message = getErrorMessage(e, tShared('An unexpected error occurred'));
      toast(tShared('Error'), { description: message });
    }
  };

  if (isInitialLoad && isLoading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-muted animate-pulse" />
            <Loader2 className="absolute inset-0 m-auto h-8 w-8 animate-spin text-primary" />
          </div>
          <p className="text-sm text-muted-foreground">{t('loading_exercises')}</p>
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
            icon={Dumbbell}
            title={t('exercises_title')}
            description={t('exercises_description')}
            stats={[{ value: totalItems, label: t('total_exercises') }]}
          />

          {/* Action Bar */}
          <motion.div variants={itemVariants} className="mb-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <ExerciseDialog
                open={isDialogOpen}
                onOpenChange={(open) => {
                  setIsDialogOpen(open);
                  if (!open) {
                    setEditingExercise(null);
                    setIsCopyMode(false);
                    setExercise(defaultExercise);
                  }
                }}
                triggerLabel={t('Create exercise')}
                triggerIcon={<Plus className="h-4 w-4 mr-2" />}
                triggerVariant="default"
                title={
                  editingExercise
                    ? t('Edit exercise')
                    : isCopyMode
                      ? t('Copy exercise')
                      : t('Create exercise')
                }
                description={
                  editingExercise
                    ? t('Update exercise details below')
                    : isCopyMode
                      ? t('copy_exercise_description')
                      : t('Enter exercise details below')
                }
                submitLabel={editingExercise ? tShared('Edit') : tShared('Create')}
              >
                <ExerciseEditor
                  value={editingExercise ?? exercise}
                  onChange={(e) =>
                    editingExercise
                      ? setEditingExercise(e as Exercise)
                      : setExercise(e as CreateExercise)
                  }
                  onSubmit={handleSubmit}
                />
              </ExerciseDialog>

              <div className="flex-1 flex items-center gap-3 flex-wrap">
                <SearchInput
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder={t('search_exercises')}
                  className="flex-1 max-w-xs"
                />

                <Select
                  value={ownerFilter}
                  onValueChange={(v) => setOwnerFilter(v as 'all' | 'mine' | 'system')}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('filter_all')}</SelectItem>
                    <SelectItem value="mine">{t('filter_mine')}</SelectItem>
                    <SelectItem value="system">{t('filter_system')}</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={muscleFilter} onValueChange={setMuscleFilter}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('filter_all_muscles')}</SelectItem>
                    {Object.values(MuscleGroup).map((m) => (
                      <SelectItem key={m} value={m}>
                        {tShared(m)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
                  <SelectTrigger className="w-36">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('filter_all_equipment')}</SelectItem>
                    {Object.values(Equipment).map((eq) => (
                      <SelectItem key={eq} value={eq}>
                        {tShared(eq)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </motion.div>

          {/* Table Section */}
          <motion.div variants={itemVariants} className="flex-1 min-h-0 flex flex-col">
            <div className="rounded-xl bg-card border border-border/60 overflow-hidden flex-1 min-h-0 flex flex-col">
              <AppDataTable
                columns={columns}
                data={data}
                loading={isLoading}
                filterColumnKey="name"
                hideSearch={true}
                externalFilterValue=""
                emptyStateTitle={t('no_exercises')}
                emptyStateDescription={t('no_exercises_description')}
                noResultsTitle={t('no_exercises_found')}
                noResultsDescription={t('no_exercises_found_description')}
                stickyHeader={true}
                fillParent
                enablePagination={false}
              />
            </div>
          </motion.div>

          {/* Pagination Section */}
          {!isInitialLoad && (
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
                    {t('exercises_count')}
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

        {/* Confirm Dialog */}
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

        {/* Info Modal */}
        {infoTemplate && (
          <ExerciseTemplateInfoModal
            template={infoTemplate}
            open={!!infoTemplate}
            onOpenChange={(open) => {
              if (!open) setInfoTemplate(null);
            }}
          />
        )}
      </div>
    </TooltipProvider>
  );
}
