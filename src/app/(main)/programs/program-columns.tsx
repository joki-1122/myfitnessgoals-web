'use client';

import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, CalendarCheck, Copy, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Program } from '@/models/program';
import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/date-utils';

export const getColumns = (
  t: ReturnType<typeof useTranslations>,
  tShared: ReturnType<typeof useTranslations>,
  onDelete: (id: string) => void,
  onEdit: (id: string) => void,
  onAssign: (program: Program) => void,
  locale: string = 'en',
  onDuplicate?: (program: Program) => void,
): ColumnDef<Program>[] => {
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
      cell: ({ row }) => (
        <div>
          <div className="font-normal">{row.original.title}</div>
          {row.original.description && (
            <div className="text-xs text-muted-foreground truncate max-w-xs mt-0.5">
              {row.original.description}
            </div>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'duration_weeks',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('duration_weeks')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <div>{t('weeksCount', { count: row.original.duration_weeks })}</div>,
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
        const program = row.original;
        return (
          <div className="flex items-center justify-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => onAssign(program)}>
                  <CalendarCheck className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('assign_program')}</p>
              </TooltipContent>
            </Tooltip>
            {onDuplicate && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => onDuplicate(program)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('duplicate')}</p>
                </TooltipContent>
              </Tooltip>
            )}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => onEdit(program.id)}>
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
                  onClick={() => onDelete(program.id)}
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
