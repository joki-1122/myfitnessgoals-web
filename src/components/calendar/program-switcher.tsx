'use client';

import { useTranslations } from 'next-intl';
import { Check, ChevronDown, History } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface PastProgramItem {
  id: string;
  title: string;
  status: 'completed' | 'cancelled';
  /** e.g. "Started Nov 9, 2026"; null when the program never had a start date. */
  startLabel: string | null;
}

interface ProgramSwitcherProps {
  /** The current program's title, or null when there is none. */
  currentTitle: string | null;
  past: PastProgramItem[];
  /** The past program being viewed, or null for the current one. */
  viewingId: string | null;
  onSelect: (id: string | null) => void;
}

/** Pill under the calendar title that switches between the current program and past ones. */
export function ProgramSwitcher({ currentTitle, past, viewingId, onSelect }: ProgramSwitcherProps) {
  const t = useTranslations('Calendar');
  if (past.length === 0) return null;

  const viewing = past.find((p) => p.id === viewingId) ?? null;
  const label = viewing?.title ?? currentTitle ?? t('pastPrograms');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="rounded-full h-9 pl-3.5 pr-3 gap-2 max-w-full"
          aria-label={t('switchProgram', { program: label })}
        >
          <History className="size-4 text-muted-foreground" aria-hidden />
          <span className="truncate">{label}</span>
          <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {currentTitle && (
          <>
            <DropdownMenuItem onSelect={() => onSelect(null)} className="gap-2">
              <span className="flex-1 min-w-0">
                <span className="block truncate">{currentTitle}</span>
                <span className="block text-xs text-muted-foreground">{t('currentProgram')}</span>
              </span>
              {!viewingId && <Check className="size-4 text-primary" aria-hidden />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {t('pastPrograms')}
        </DropdownMenuLabel>
        {past.map((p) => (
          <DropdownMenuItem key={p.id} onSelect={() => onSelect(p.id)} className="gap-2">
            <span className="flex-1 min-w-0">
              <span className="block truncate">{p.title}</span>
              <span className="block text-xs text-muted-foreground">
                {p.startLabel ?? t('neverStarted')}
              </span>
            </span>
            <span
              className={cn(
                'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold',
                p.status === 'cancelled'
                  ? 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error-border)]'
                  : 'bg-[var(--teal-subdued)] text-[var(--on-teal)] border-[var(--teal-border)]',
              )}
            >
              {t(`programStatus.${p.status}`)}
            </span>
            {viewingId === p.id && <Check className="size-4 text-primary" aria-hidden />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
