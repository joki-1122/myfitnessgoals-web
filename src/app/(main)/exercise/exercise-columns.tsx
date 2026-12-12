'use client';

import { ColumnDef } from '@tanstack/react-table';
import { ArrowUpDown, Copy, Dumbbell, Info, Pencil, Trash2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Exercise } from '@/models/exercise';
import { useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';

const isSystemTemplate = (exercise: Exercise) =>
  exercise.created_by === null || exercise.created_by === undefined;

export const getColumns = (
  t: ReturnType<typeof useTranslations>,
  tShared: ReturnType<typeof useTranslations>,
  onDelete: (id: string | undefined) => void,
  onEdit: (exercise: Exercise) => Promise<void>,
  onCopy: (exercise: Exercise) => void,
  onInfo: (exercise: Exercise) => void,
): ColumnDef<Exercise>[] => {
  return [
    {
      accessorKey: 'name',
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('Name')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const exercise = row.original;
        const avatar = exercise.image_url ? (
          <Image
            src={exercise.image_url}
            alt={exercise.name}
            width={36}
            height={36}
            className="w-9 h-9 rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center shrink-0">
            <Dumbbell className="h-4 w-4 text-muted-foreground" />
          </div>
        );

        return (
          <div className="flex items-center gap-2.5 pl-4">
            {avatar}
            {exercise.link ? (
              <a
                href={exercise.link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-foreground hover:text-primary transition-colors"
              >
                {exercise.name}
                <ExternalLink className="w-3 h-3 text-muted-foreground shrink-0" />
              </a>
            ) : (
              <span>{exercise.name}</span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'modality',
      header: () => t('Modality'),
      cell: ({ row }) => {
        const modality = row.original.modality;
        return modality ? (
          <Badge variant="secondary" className="text-xs font-normal">
            {t(`modality_${modality}`)}
          </Badge>
        ) : null;
      },
    },
    {
      accessorKey: 'primary_muscle_groups',
      meta: { className: 'hidden md:table-cell' },
      header: () => <div className="text-center">{t('Primary muscles')}</div>,
      cell: ({ row }) => {
        const groups = row.original.primary_muscle_groups;
        if (!groups?.length) return null;
        return (
          <div className="flex flex-wrap gap-1 justify-center">
            {groups.map((m) => (
              <Badge key={m} variant="secondary" className="text-xs font-normal">
                {tShared(m)}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: 'secondary_muscle_groups',
      meta: { className: 'hidden lg:table-cell' },
      header: () => <div className="text-center">{t('Secondary muscles')}</div>,
      cell: ({ row }) => {
        const groups = row.original.secondary_muscle_groups;
        if (!groups?.length) return null;
        return (
          <div className="flex flex-wrap gap-1 justify-center">
            {groups.map((m) => (
              <Badge key={m} variant="outline" className="text-xs font-normal">
                {tShared(m)}
              </Badge>
            ))}
          </div>
        );
      },
    },
    {
      accessorKey: 'description',
      meta: { className: 'hidden xl:table-cell' },
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          {t('Description')}
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      id: 'actions',
      header: () => <div className="text-center">{tShared('Actions')}</div>,
      enableHiding: false,
      cell: ({ row }) => {
        const exercise = row.original;
        const isSystem = isSystemTemplate(exercise);

        if (isSystem) {
          return (
            <div className="flex items-center justify-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => onInfo(exercise)}>
                    <Info className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('exercise_info')}</p>
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="sm" onClick={() => onCopy(exercise)}>
                    <Copy className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('copy_exercise')}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          );
        }

        return (
          <div className="flex items-center justify-center gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => onInfo(exercise)}>
                  <Info className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{t('exercise_info')}</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" onClick={() => void onEdit(exercise)}>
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
                  onClick={() => onDelete(exercise.id)}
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
