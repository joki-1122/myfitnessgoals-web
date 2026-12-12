'use client';

import { useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { format } from 'date-fns';
import { hr as hrLocale } from 'date-fns/locale';
import { hr as hrDayPickerLocale } from 'react-day-picker/locale';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { scheduleAssignment } from '@/lib/services';
import { datePattern } from '@/lib/date-utils';
import {
  firstWeek,
  planSessionDates,
  suggestStartDate,
  weekPattern,
  workoutsPerWeek,
} from '@/lib/program-start';
import type { Program, ProgramAssignment } from '@/models/program';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type StartChoice = 'suggested' | 'today' | 'custom';

interface StartProgramHeroProps {
  assignment: ProgramAssignment;
  /** The client's copy of the program; null while it loads. */
  program: Program | null;
  routineTitles: Map<string, string>;
  /** Today in the browser's timezone (YYYY-MM-DD). */
  today: string;
  onStarted: () => void;
}

const asDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** The client picks a start date for a program their coach assigned with "let client choose". */
export function StartProgramHero({
  assignment,
  program,
  routineTitles,
  today,
  onStarted,
}: StartProgramHeroProps) {
  const t = useTranslations('Calendar');
  const locale = useLocale();
  const dateFnsLocale = locale === 'hr' ? { locale: hrLocale } : undefined;
  const fmt = (iso: string, pattern: string) => format(asDate(iso), pattern, dateFnsLocale);

  const suggested = suggestStartDate(today);
  const [choice, setChoice] = useState<StartChoice>('suggested');
  const [customDate, setCustomDate] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [starting, setStarting] = useState(false);

  const startDate =
    choice === 'suggested' ? suggested : choice === 'today' ? today : (customDate ?? '');

  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const planned = useMemo(
    () => (program && startDate ? planSessionDates(program, startDate) : []),
    [program, startDate],
  );
  const weekOne = useMemo(() => firstWeek(planned, startDate), [planned, startDate]);
  const pattern = useMemo(() => (program ? weekPattern(program) : []), [program]);

  const titleOf = (routineId: string) => routineTitles.get(routineId) || t('session');

  const firstSessionLine = (start: string) => {
    if (!program) return null;
    const first = planSessionDates(program, start)[0];
    if (!first) return t('startNoSessions');
    return t('startFirstSession', {
      date: fmt(first.date, datePattern('weekdayDayMonth', locale)),
      routine: titleOf(first.routineId),
    });
  };

  const start = async () => {
    if (!startDate) return;
    setStarting(true);
    try {
      await scheduleAssignment(
        assignment.id,
        { start_date: startDate, client_timezone: timezone },
        locale,
      );
      toast.success(t('startSuccess'));
      onStarted();
    } catch {
      toast.error(t('startError'));
    } finally {
      setStarting(false);
    }
  };

  if (!program) {
    return <Skeleton className="h-[420px] w-full rounded-xl" />;
  }

  const options: { value: StartChoice; title: string; hint: string | null }[] = [
    {
      value: 'suggested',
      title: fmt(suggested, datePattern('longWeekdayDayMonth', locale)),
      hint: `${suggested === today ? t('startTodayRecommended') : t('startRecommended')} · ${firstSessionLine(suggested)}`,
    },
    ...(suggested !== today
      ? [
          {
            value: 'today' as const,
            title: `${t('today')}, ${fmt(today, datePattern('weekdayDayMonth', locale))}`,
            hint: firstSessionLine(today),
          },
        ]
      : []),
  ];

  return (
    <section
      aria-label={t('startAria')}
      className="bg-card border border-border rounded-xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-2"
    >
      {/* ── what the coach assigned ── */}
      <div className="bg-[var(--ocean)] text-primary-foreground p-6 md:p-8 flex flex-col gap-4">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary-foreground/70">
          {t('startEyebrow')}
        </span>
        <h2
          className="text-3xl md:text-4xl font-light leading-tight tracking-tight"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {program.title}
        </h2>
        <p className="text-[15px] text-primary-foreground/85">{t('startDesc')}</p>
        <div className="flex flex-wrap gap-2">
          <span className="text-[13px] px-3 py-1 rounded-full bg-primary-foreground/15 tabular-nums">
            {t('startWeeks', { count: program.duration_weeks })}
          </span>
          <span className="text-[13px] px-3 py-1 rounded-full bg-primary-foreground/15 tabular-nums">
            {t('startPerWeek', { count: workoutsPerWeek(program) })}
          </span>
        </div>
        <ul aria-label={t('startPattern')} className="grid grid-cols-7 gap-1.5 mt-1">
          {pattern.map((d) => {
            const dayName = format(
              // 2024-01-01 is a Monday; weekday 0 (Sunday) maps to the 7th.
              new Date(2024, 0, d.weekday === 0 ? 7 : d.weekday),
              'EEE',
              dateFnsLocale,
            );
            return (
              <li
                key={d.weekday}
                title={d.routineId ? titleOf(d.routineId) : undefined}
                className={cn(
                  'h-14 rounded-lg flex flex-col items-center justify-center gap-0.5 px-1 min-w-0',
                  d.routineId
                    ? 'bg-background text-foreground'
                    : 'bg-primary-foreground/10 text-primary-foreground/75 border border-dashed border-primary-foreground/30',
                )}
              >
                <span className="text-[10px] uppercase tracking-wide">{dayName}</span>
                <span className="text-xs font-medium truncate max-w-full">
                  {d.routineId ? titleOf(d.routineId) : t('startRest')}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── pick a date ── */}
      <div className="p-6 md:p-8 flex flex-col gap-5">
        <div className="space-y-3">
          <Label
            id="start-choice-label"
            className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground"
          >
            {t('startWhen')}
          </Label>
          <RadioGroup
            aria-labelledby="start-choice-label"
            value={choice}
            onValueChange={(v) => {
              setChoice(v as StartChoice);
              if (v === 'custom' && !customDate) setPickerOpen(true);
            }}
            className="gap-2"
          >
            {options.map((o) => (
              <Label
                key={o.value}
                htmlFor={`start-${o.value}`}
                className={cn(
                  'flex items-center gap-3 rounded-lg border p-3.5 cursor-pointer font-normal transition-colors',
                  choice === o.value
                    ? 'border-primary ring-1 ring-primary'
                    : 'border-border hover:bg-muted/50',
                )}
              >
                <RadioGroupItem value={o.value} id={`start-${o.value}`} />
                <span className="flex flex-col min-w-0">
                  <span className="text-[15px]">{o.title}</span>
                  {o.hint && <span className="text-xs text-muted-foreground">{o.hint}</span>}
                </span>
              </Label>
            ))}

            <div
              className={cn(
                'flex flex-wrap items-center gap-3 rounded-lg border p-3.5 transition-colors',
                choice === 'custom' ? 'border-primary ring-1 ring-primary' : 'border-border',
              )}
            >
              <RadioGroupItem value="custom" id="start-custom" />
              <Label htmlFor="start-custom" className="text-[15px] font-normal cursor-pointer">
                {t('startPickOther')}
              </Label>
              <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full ml-auto"
                    aria-label={t('startPickOther')}
                  >
                    <CalendarIcon className="size-4" />
                    {customDate
                      ? fmt(customDate, datePattern('weekdayDayMonth', locale))
                      : t('startChooseDate')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                  <Calendar
                    mode="single"
                    locale={locale === 'hr' ? hrDayPickerLocale : undefined}
                    selected={customDate ? asDate(customDate) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        setCustomDate(format(date, 'yyyy-MM-dd'));
                        setChoice('custom');
                      }
                      setPickerOpen(false);
                    }}
                    disabled={{ before: asDate(today) }}
                    autoFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </RadioGroup>
        </div>

        <div
          className="rounded-lg border border-border bg-muted/40 p-3.5 space-y-2"
          aria-live="polite"
        >
          <span className="text-[13px] text-muted-foreground">{t('startFirstWeek')}</span>
          {!startDate ? (
            <p className="text-sm text-muted-foreground">{t('startChooseDateFirst')}</p>
          ) : weekOne.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('startFirstWeekEmpty')}</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {weekOne.map((p) => (
                <li
                  key={p.date}
                  className="text-[13px] px-2.5 py-1.5 rounded-lg bg-[var(--ocean-subdued)] text-[var(--ocean-press)]"
                >
                  <span className="font-mono font-medium tabular-nums">
                    {fmt(p.date, datePattern('weekdayDay', locale))}
                  </span>{' '}
                  {titleOf(p.routineId)}
                </li>
              ))}
            </ul>
          )}
          {planned.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {t('startLastSession', {
                date: fmt(planned[planned.length - 1].date, datePattern('weekdayDayMonth', locale)),
                tz: timezone,
              })}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            className="rounded-full h-11 px-6"
            onClick={start}
            disabled={!startDate || starting || planned.length === 0}
          >
            {starting && <Loader2 className="size-4 animate-spin" />}
            {starting ? t('startStarting') : t('startButton')}
          </Button>
          <span className="text-[13px] text-muted-foreground">{t('startHint')}</span>
        </div>
      </div>
    </section>
  );
}
