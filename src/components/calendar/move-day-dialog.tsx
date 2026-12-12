'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { moveTrainingDay } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import { WEEK_ORDER, previewMove, trainingDays, type Weekday } from '@/lib/move-day';
import { cn } from '@/lib/utils';
import type { CalendarSession, Program, ProgramWeekdayOverride } from '@/models/program';

interface MoveDayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignmentId: string;
  program: Pick<Program, 'week_templates'>;
  overrides: ProgramWeekdayOverride[] | null | undefined;
  sessions: CalendarSession[];
  /** Routine id → title, for the day labels. */
  routineTitles: Map<string, string>;
  today: string;
  locale: string;
  /** Trainer copy names the client; client copy says "your". */
  clientFirstName?: string;
  onMoved: () => void;
}

// 2026-11-22 is a Sunday, so REF_SUNDAY + n is weekday n.
const REF_SUNDAY = Date.UTC(2026, 10, 22);

export function MoveDayDialog({
  open,
  onOpenChange,
  assignmentId,
  program,
  overrides,
  sessions,
  routineTitles,
  today,
  locale,
  clientFirstName,
  onMoved,
}: MoveDayDialogProps) {
  const t = useTranslations('MoveDay');
  const dateLocale = locale === 'hr' ? 'hr-HR' : 'en-US';

  const dayName = (w: number, style: 'short' | 'long') =>
    new Date(REF_SUNDAY + w * 86_400_000).toLocaleDateString(dateLocale, {
      weekday: style,
      timeZone: 'UTC',
    });
  const fmtDate = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString(dateLocale, {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });

  const days = useMemo(() => trainingDays(program, overrides), [program, overrides]);
  const label = (w: Weekday) =>
    (days.get(w)?.routineIds ?? []).map((id) => routineTitles.get(id) ?? t('training')).join(' / ');

  const [from, setFrom] = useState<Weekday | null>(null);
  const [to, setTo] = useState<Weekday | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setFrom(null);
      setTo(null);
    }
  }, [open]);

  const preview = useMemo(
    () => (from != null && to != null ? previewMove(sessions, from, to, today) : null),
    [sessions, from, to, today],
  );

  const fromDay = from != null ? days.get(from) : undefined;
  const canMoveBack =
    !!fromDay && fromDay.originalWeekday !== from && !days.has(fromDay.originalWeekday);

  const submit = async () => {
    if (from == null || to == null) return;
    setSaving(true);
    try {
      await moveTrainingDay(assignmentId, from, to, locale);
      toast.success(t('success', { from: dayName(from, 'long'), to: dayName(to, 'long') }));
      onOpenChange(false);
      onMoved();
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const tile =
    'h-16 rounded-lg flex flex-col items-center justify-center gap-0.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  const blocked = !preview || preview.moves.length === 0 || preview.conflicts.length > 0;

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && onOpenChange(o)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-light tracking-tight">{t('title')}</DialogTitle>
          <DialogDescription>
            {clientFirstName ? t('desc_trainer', { name: clientFirstName }) : t('desc_client')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {/* step 1 */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              {t('step_from')}
            </legend>
            <div role="radiogroup" aria-label={t('step_from')} className="grid grid-cols-7 gap-1.5">
              {WEEK_ORDER.map((w) => {
                const d = days.get(w);
                const selected = from === w;
                return (
                  <button
                    key={w}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${dayName(w, 'long')}, ${d ? label(w) : t('rest')}`}
                    disabled={!d || saving}
                    onClick={() => {
                      setFrom(w);
                      setTo(null);
                    }}
                    className={cn(
                      tile,
                      selected
                        ? 'border-2 border-[var(--ocean)] bg-primary/10 text-foreground'
                        : d
                          ? 'border border-border bg-card hover:bg-muted'
                          : 'border border-dashed border-border/70 bg-muted/30 text-muted-foreground/60 cursor-default',
                    )}
                  >
                    <span className="font-medium">{dayName(w, 'short')}</span>
                    <span className="text-[11px] truncate max-w-full px-1">
                      {d ? label(w) : t('rest')}
                    </span>
                    {d && d.originalWeekday !== w && (
                      <span className="text-[10px] text-muted-foreground">
                        {t('moved_from', { day: dayName(d.originalWeekday, 'short') })}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* step 2 */}
          <fieldset className="space-y-2" disabled={from == null || saving}>
            <legend
              className={cn(
                'text-xs font-semibold uppercase tracking-wider mb-2',
                from == null ? 'text-muted-foreground/50' : 'text-muted-foreground',
              )}
            >
              {t('step_to')}
            </legend>
            <div role="radiogroup" aria-label={t('step_to')} className="grid grid-cols-7 gap-1.5">
              {WEEK_ORDER.map((w) => {
                const used = days.has(w);
                const isSource = from === w;
                const selected = to === w;
                return (
                  <button
                    key={w}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${dayName(w, 'long')}, ${used ? t('unavailable') : t('free')}`}
                    title={used ? (isSource ? t('tip_source') : t('tip_used')) : undefined}
                    disabled={used || from == null}
                    onClick={() => setTo(w)}
                    className={cn(
                      tile,
                      selected
                        ? 'border-2 border-[var(--teal)] bg-[var(--teal)]/10 text-foreground'
                        : used
                          ? 'border border-border/50 bg-muted/40 text-muted-foreground/60 cursor-not-allowed'
                          : 'border border-border bg-card hover:bg-muted disabled:opacity-50 disabled:cursor-default',
                    )}
                  >
                    <span className="font-medium">{dayName(w, 'short')}</span>
                    <span className="text-[11px] truncate max-w-full px-1">
                      {isSource
                        ? t('now')
                        : used
                          ? label(w)
                          : selected && from != null
                            ? label(from)
                            : t('free')}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">{t('unavailable_hint')}</p>
            {canMoveBack && fromDay && (
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto p-0"
                onClick={() => setTo(fromDay.originalWeekday)}
              >
                <Undo2 className="size-3.5" />
                {t('move_back', { day: dayName(fromDay.originalWeekday, 'long') })}
              </Button>
            )}
          </fieldset>

          {/* preview */}
          {preview && from != null && to != null && (
            <div
              aria-live="polite"
              className={cn(
                'rounded-lg px-3.5 py-3 text-sm space-y-1',
                preview.conflicts.length > 0
                  ? 'bg-[var(--error-bg)] text-[var(--error)]'
                  : 'bg-[var(--teal)]/10',
              )}
            >
              {preview.conflicts.length > 0 ? (
                <p>{t('conflict', { date: fmtDate(preview.conflicts[0]) })}</p>
              ) : preview.moves.length === 0 ? (
                <p>{t('nothing', { from: dayName(from, 'long') })}</p>
              ) : (
                <>
                  <p>
                    {t('preview', {
                      count: preview.moves.length,
                      routine: label(from),
                      from: dayName(from, 'long'),
                      to: dayName(to, 'long'),
                    })}{' '}
                    {t.rich('preview_first', {
                      date: fmtDate(preview.moves[0].to),
                      b: (chunks) => <strong className="font-medium">{chunks}</strong>,
                    })}
                  </p>
                  {preview.stays.length > 0 && (
                    <p className="text-muted-foreground">
                      {t('preview_stays', {
                        from: dayName(from, 'long'),
                        date: fmtDate(preview.stays[0]),
                        to: dayName(to, 'long'),
                      })}
                    </p>
                  )}
                  <p className="text-muted-foreground">{t('preview_rest')}</p>
                </>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2">
          <Button
            variant="ghost"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {t('cancel')}
          </Button>
          <Button className="rounded-full" onClick={submit} disabled={blocked || saving}>
            {saving && <Loader2 className="size-4 animate-spin" />}
            {from != null && to != null
              ? t('submit_named', { from: dayName(from, 'long'), to: dayName(to, 'long') })
              : t('submit')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
