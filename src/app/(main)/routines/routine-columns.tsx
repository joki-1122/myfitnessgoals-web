'use client';

import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Routine } from '@/models/routine';
import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/date-utils';

export const getColumns = (
  t: ReturnType<typeof useTranslations>,
  tShared: ReturnType<typeof useTranslations>,
  onDelete: (id: string) => void,
  onEdit: (id: string) => void,
  currentUserId: string | null,
  locale: string = 'en',
): ColumnDef<Routine>[] => {
  return [
    {
      accessorKey: 'title',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('title')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div className="font-normal">{row.original.title}</div>,
    },
    {
      accessorKey: 'exercises',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('exercises_count')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div>{t('exercisesCount', { count: row.original.exercises?.length || 0 })}</div>
      ),
      sortingFn: (rowA, rowB) => {
        const lengthA = rowA.original.exercises?.length || 0;
        const lengthB = rowB.original.exercises?.length || 0;
        return lengthA - lengthB;
      },
    },
    {
      accessorKey: 'created_at',
      meta: { className: 'hidden sm:table-cell' },
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('created_at')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <div>
          {row.original.created_at
            ? formatDate(row.original.created_at, locale, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : '—'}
        </div>
      ),
    },
    {
      id: 'actions',
      header: () => <div className="text-center">{tShared('Actions')}</div>,
      enableHiding: false,
      cell: ({ row }) => {
        const routine = row.original;
        const canModify = !routine.created_by || routine.created_by === currentUserId;

        if (!canModify) return null;

        return (
          <div className="flex items-center justify-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => onEdit(routine.id)}>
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
                  size="sm"
                  onClick={() => onDelete(routine.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{tShared('Delete')}</p>
              </TooltipContent>
            </Tooltip>
          </div>
        );
      },
    },
  ];
};
