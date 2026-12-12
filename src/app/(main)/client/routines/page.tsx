'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { motion } from 'framer-motion';
import { ListOrdered, Search, Loader2, Dumbbell, Plus, Pencil, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import { getRoutines, deleteRoutine } from '@/lib/services';
import type { Routine } from '@/models/routine';
import { containerVariants, itemVariants } from '@/lib/animations';
import { ConfirmDialog } from '@/components/app-confirm-dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { toast } from 'sonner';

type Tab = 'assigned' | 'mine';

export default function ClientRoutinesPage() {
  const t = useTranslations('ClientRoutines');
  const tShared = useTranslations();
  const locale = useLocale();
  const router = useRouter();
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('assigned');
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; routineId: string | null }>({
    open: false,
    routineId: null,
  });
  const pageSize = 10;

  const handleEdit = (id: string) => {
    router.push(`/client/routines/${id}/edit`);
  };

  const handleDelete = async () => {
    if (!confirmDialog.routineId) return;
    try {
      await deleteRoutine(confirmDialog.routineId, locale);
      setRoutines((prev) => prev.filter((r) => r.id !== confirmDialog.routineId));
      setTotalCount((prev) => prev - 1);
      toast.success(t('routine_deleted_successfully'));
    } catch (error) {
      console.error('Failed to delete routine:', error);
      toast.error(t('failed_to_delete_routine'));
    }
  };

  const fetchRoutines = useCallback(async () => {
    setIsLoading(true);
    try {
      const userId = localStorage.getItem('user_id') || undefined;
      const res =
        tab === 'assigned'
          ? await getRoutines(
              locale,
              page,
              pageSize,
              search || undefined,
              undefined,
              userId,
              undefined,
            )
          : await getRoutines(
              locale,
              page,
              pageSize,
              search || undefined,
              undefined,
              undefined,
              userId,
            );
      setRoutines(res.data.items || res.data.results || []);
      setTotalCount(res.data.total_items || res.data.count || 0);
    } catch (error) {
      console.error('Failed to fetch routines:', error);
    } finally {
      setIsLoading(false);
    }
  }, [locale, page, search, tab]);

  useEffect(() => {
    fetchRoutines();
  }, [fetchRoutines]);

  const handleTabChange = (newTab: Tab) => {
    if (newTab !== tab) {
      setTab(newTab);
      setPage(1);
    }
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  const emptyTitle = tab === 'assigned' ? t('no_routines') : t('no_my_routines');
  const emptyDescription =
    tab === 'assigned' ? t('no_routines_description') : t('no_my_routines_description');

  return (
    <TooltipProvider>
      <div className="min-h-full bg-background">
        <motion.div
          className="relative z-10 container mx-auto py-12 px-4 lg:px-6"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Header */}
          <motion.div variants={itemVariants} className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center">
                <ListOrdered className="w-4 h-4 text-muted-foreground" />
              </div>
              <h1 className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground">
                {t('title')}
              </h1>
            </div>
            <p className="text-muted-foreground text-sm">{t('description')}</p>
          </motion.div>

          {/* Search & Create */}
          <motion.div variants={itemVariants} className="mb-6">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              {tab === 'mine' && (
                <Button
                  variant="default"
                  className="rounded-full"
                  onClick={() => router.push('/client/routines/create')}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  {t('create_routine')}
                </Button>
              )}
              <div className="relative max-w-md flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t('search_placeholder')}
                  className="pl-10"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          </motion.div>

          {/* Tabs */}
          <motion.div variants={itemVariants} className="mb-6">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleTabChange('assigned')}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-full font-normal text-sm transition-colors
                  ${
                    tab === 'assigned'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40'
                  }
                `}
              >
                <ListOrdered className="w-4 h-4" />
                <span>{t('tab_assigned')}</span>
              </button>
              <button
                onClick={() => handleTabChange('mine')}
                className={`
                  flex items-center gap-2 px-4 py-2 rounded-full font-normal text-sm transition-colors
                  ${
                    tab === 'mine'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-card border border-border/60 text-muted-foreground hover:text-foreground hover:bg-secondary/40'
                  }
                `}
              >
                <Dumbbell className="w-4 h-4" />
                <span>{t('tab_my_routines')}</span>
              </button>
            </div>
          </motion.div>

          {/* Table */}
          <motion.div variants={itemVariants}>
            <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
              {isLoading ? (
                <div className="p-12 text-center">
                  <Loader2 className="w-8 h-8 text-muted-foreground animate-spin mx-auto" />
                  <p className="text-sm text-muted-foreground mt-3">{t('loading')}</p>
                </div>
              ) : routines.length > 0 ? (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border/60 bg-secondary/40">
                          <th className="text-left py-3 px-4 text-sm font-normal text-muted-foreground">
                            {t('col_title')}
                          </th>
                          <th className="text-left py-3 px-4 text-sm font-normal text-muted-foreground">
                            {t('col_exercises')}
                          </th>
                          <th className="text-left py-3 px-4 text-sm font-normal text-muted-foreground">
                            {t('col_created')}
                          </th>
                          {tab === 'mine' && (
                            <th className="text-right py-3 px-4 text-sm font-normal text-muted-foreground">
                              {t('col_actions')}
                            </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {routines.map((routine) => (
                          <tr
                            key={routine.id}
                            className={`hover:bg-secondary/40 transition-colors ${tab === 'assigned' ? 'cursor-pointer' : ''}`}
                            onClick={
                              tab === 'assigned'
                                ? () => router.push(`/client/routines/${routine.id}`)
                                : undefined
                            }
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-secondary">
                                  {tab === 'assigned' ? (
                                    <ListOrdered className="w-4 h-4 text-muted-foreground" />
                                  ) : (
                                    <Dumbbell className="w-4 h-4 text-muted-foreground" />
                                  )}
                                </div>
                                <span className="text-sm font-light text-foreground">
                                  {routine.title}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-sm text-muted-foreground tabular-nums">
                              {routine.exercises?.length || 0}
                            </td>
                            <td className="py-3 px-4 text-sm text-muted-foreground">
                              {routine.created_at
                                ? new Date(routine.created_at).toLocaleDateString()
                                : '-'}
                            </td>
                            {tab === 'mine' && (
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-end gap-1">
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8"
                                        onClick={() => handleEdit(routine.id)}
                                      >
                                        <Pencil className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{tShared('Edit')}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                        onClick={() =>
                                          setConfirmDialog({ open: true, routineId: routine.id })
                                        }
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{tShared('Delete')}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  <div className="flex items-center justify-between p-4 border-t border-border/60">
                    <p className="text-sm text-muted-foreground tabular-nums">
                      {t('showing')} {(page - 1) * pageSize + 1}-
                      {Math.min(page * pageSize, totalCount)} {t('of')} {totalCount}
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        disabled={page <= 1}
                        onClick={() => setPage((p) => p - 1)}
                      >
                        {t('previous')}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="rounded-full"
                        disabled={page >= totalPages}
                        onClick={() => setPage((p) => p + 1)}
                      >
                        {t('next')}
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-12 text-center">
                  <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center mx-auto mb-4">
                    {tab === 'assigned' ? (
                      <ListOrdered className="w-5 h-5 text-muted-foreground" />
                    ) : (
                      <Dumbbell className="w-5 h-5 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-[15px] font-medium text-foreground mb-1">{emptyTitle}</p>
                  <p className="text-sm text-muted-foreground">{emptyDescription}</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>

        <ConfirmDialog
          open={confirmDialog.open}
          onOpenChangeAction={(open) =>
            setConfirmDialog({ open, routineId: open ? confirmDialog.routineId : null })
          }
          onConfirmAction={handleDelete}
          title={t('confirm_delete_title')}
          description={t('confirm_delete_description')}
          variant="destructive"
        />
      </div>
    </TooltipProvider>
  );
}
