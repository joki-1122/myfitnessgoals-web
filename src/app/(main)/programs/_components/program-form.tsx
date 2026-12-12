'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import {
  Plus,
  Trash2,
  Loader2,
  Search,
  X,
  MessageSquare,
  ArrowUp,
  ArrowDown,
  Copy,
  TrendingDown,
  TrendingUp,
  Info,
  Pencil,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';
import {
  getRoutine,
  getRoutines,
  createProgram,
  updateProgram,
  ProgramPayload,
} from '@/lib/services';
import { containerVariants, itemVariants } from '@/lib/animations';
import type { Program, WeekTemplateForm, ProgramDayForm } from '@/models/program';
import type { Routine } from '@/models/routine';
import { RoutineEditorDialog } from '@/components/routine/RoutineEditorDialog';

// Display order: Mon first, Sun last
const DISPLAY_WEEKDAYS = [1, 2, 3, 4, 5, 6, 0];
const DAY_ABBR_BASE = new Date(2024, 0, 1); // known Monday
const MAX_WEEKS = 52;

function getDayAbbr(weekday: number, locale: string): string {
  // weekday 0=Sun … 6=Sat; offset from our Monday base
  const offset = weekday === 0 ? 6 : weekday - 1;
  const d = new Date(DAY_ABBR_BASE);
  d.setDate(DAY_ABBR_BASE.getDate() + offset);
  return new Intl.DateTimeFormat(locale === 'hr' ? 'hr-HR' : 'en-US', { weekday: 'short' }).format(
    d,
  );
}

function emptyDay(): ProgramDayForm {
  return { slot_type: 'rest', routine_id: null, notes: '' };
}

function emptyTemplate(): WeekTemplateForm {
  return { label: '', load_modifier_percent: null, is_deload: false, days: {} };
}

function templateFromApi(template: Program['week_templates'][number]): WeekTemplateForm {
  const days: Record<number, ProgramDayForm> = {};
  for (const d of template.days) {
    days[d.weekday] = {
      slot_type: d.slot_type,
      routine_id: d.routine_id,
      notes: d.notes ?? '',
    };
  }
  return {
    label: template.label ?? '',
    load_modifier_percent: template.load_modifier_percent ?? null,
    is_deload: template.is_deload ?? false,
    days,
  };
}

const PAGE_SIZE = 8;

interface RoutinePickerProps {
  locale: string;
  t: ReturnType<typeof useTranslations>;
  selectedId: string | null;
  onSelect: (routine: Routine) => void;
}

function RoutinePicker({ locale, t, selectedId, onSelect }: RoutinePickerProps) {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const timer = setTimeout(
      () => {
        setLoading(true);
        getRoutines(locale, page, PAGE_SIZE, search || undefined, false)
          .then((res) => {
            setRoutines(res.data.items ?? []);
            setTotalPages(res.data.total_pages ?? 1);
          })
          .catch(() => setRoutines([]))
          .finally(() => setLoading(false));
      },
      search ? 300 : 0,
    );
    return () => clearTimeout(timer);
  }, [locale, page, search]);

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder={t('search_routines')}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          className="pl-8 h-9 text-sm bg-secondary/50 border-border rounded-lg focus:bg-card"
        />
      </div>
      <div className="rounded-xl border border-border overflow-hidden bg-card">
        <div className="max-h-48 overflow-y-auto divide-y divide-border/50">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
            </div>
          ) : routines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 gap-1.5">
              <p className="text-sm font-medium text-foreground">
                {search ? t('no_routines_found') : t('no_routines_available')}
              </p>
            </div>
          ) : (
            routines.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelect(r)}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors group',
                  r.id === selectedId ? 'bg-[#dceffd] dark:bg-[#11324d]' : 'hover:bg-secondary/50',
                )}
              >
                <span
                  className={cn(
                    'flex-none w-2 h-2 rounded-full transition-colors shrink-0',
                    r.id === selectedId
                      ? 'bg-primary'
                      : 'bg-border group-hover:bg-muted-foreground/40',
                  )}
                />
                <span
                  className={cn(
                    'flex-1 truncate text-sm',
                    r.id === selectedId ? 'font-medium text-primary' : 'text-foreground',
                  )}
                >
                  {r.title}
                </span>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-secondary text-muted-foreground shrink-0">
                  {t('exercisesCount', { count: r.exercises?.length ?? 0 })}
                </span>
              </button>
            ))
          )}
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-3 py-1.5 border-t border-border/50 text-xs text-muted-foreground bg-secondary/20">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 rounded-full"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              ←
            </Button>
            <span className="tabular-nums">
              {page}/{totalPages}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 px-2 rounded-full"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface ProgramFormProps {
  program?: Program;
}

export function ProgramForm({ program }: ProgramFormProps) {
  const t = useTranslations('Programs');
  const locale = useLocale();
  const router = useRouter();
  const isEdit = !!program;

  const [title, setTitle] = useState(program?.title ?? '');
  const [description, setDescription] = useState(program?.description ?? '');
  const [templates, setTemplates] = useState<WeekTemplateForm[]>(
    program?.week_templates?.length
      ? program.week_templates.map(templateFromApi)
      : [emptyTemplate()],
  );
  const [saving, setSaving] = useState(false);
  const [selectedDay, setSelectedDay] = useState<{ ti: number; wd: number } | null>(null);

  // Routine name cache for display (populated via onSelect in the picker)
  const [routineNames, setRoutineNames] = useState<Record<string, string>>({});

  // Pre-warm the name cache from the program data when editing
  useEffect(() => {
    if (!program?.week_templates?.length) return;
    const ids = [
      ...new Set(
        program.week_templates.flatMap((tpl) =>
          tpl.days.filter((d) => d.routine_id).map((d) => d.routine_id!),
        ),
      ),
    ];
    if (!ids.length) return;
    Promise.all(
      ids.map((id) =>
        getRoutine(id, locale).then((res) => ({ id, title: res.data.title as string })),
      ),
    )
      .then((results) => {
        setRoutineNames((prev) => {
          const next = { ...prev };
          for (const { id, title } of results) next[id] = title;
          return next;
        });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setDay = useCallback((ti: number, wd: number, update: Partial<ProgramDayForm>) => {
    setTemplates((prev) => {
      const next = prev.map((tpl, i) => {
        if (i !== ti) return tpl;
        const existing = tpl.days[wd] ?? emptyDay();
        return { ...tpl, days: { ...tpl.days, [wd]: { ...existing, ...update } } };
      });
      return next;
    });
  }, []);

  const setTemplateLabel = (ti: number, label: string) => {
    setTemplates((prev) => prev.map((tpl, i) => (i === ti ? { ...tpl, label } : tpl)));
  };

  const setTemplateOptions = (
    ti: number,
    opts: { load_modifier_percent?: number | null; is_deload?: boolean },
  ) => {
    setTemplates((prev) => prev.map((tpl, i) => (i === ti ? { ...tpl, ...opts } : tpl)));
  };

  const addTemplate = () => {
    setTemplates((prev) => [
      ...prev,
      { ...emptyTemplate(), label: t('week_n', { n: prev.length + 1 }) },
    ]);
    setSelectedDay(null);
  };

  const removeTemplate = (ti: number) => {
    setTemplates((prev) => prev.filter((_, i) => i !== ti));
    setSelectedDay(null);
  };

  const moveTemplateUp = (ti: number) => {
    if (ti === 0) return;
    setTemplates((prev) => {
      const next = [...prev];
      [next[ti - 1], next[ti]] = [next[ti], next[ti - 1]];
      return next;
    });
    setSelectedDay(null);
  };

  const moveTemplateDown = (ti: number) => {
    setTemplates((prev) => {
      if (ti >= prev.length - 1) return prev;
      const next = [...prev];
      [next[ti], next[ti + 1]] = [next[ti + 1], next[ti]];
      return next;
    });
    setSelectedDay(null);
  };

  const copyTemplate = (ti: number) => {
    setTemplates((prev) => {
      const src = prev[ti];
      const clone: WeekTemplateForm = {
        label: src.label ? `${src.label} ${t('copy_suffix')}` : '',
        load_modifier_percent: src.load_modifier_percent,
        is_deload: src.is_deload,
        days: Object.fromEntries(Object.entries(src.days).map(([wd, d]) => [wd, { ...d }])),
      };
      const next = [...prev];
      next.splice(ti + 1, 0, clone);
      return next;
    });
    setSelectedDay(null);
  };

  const toggleDay = (ti: number, wd: number) => {
    const isSame = selectedDay?.ti === ti && selectedDay?.wd === wd;
    setSelectedDay(isSame ? null : { ti, wd });
  };

  const handleRoutineSelect = (ti: number, wd: number, routine: Pick<Routine, 'id' | 'title'>) => {
    setDay(ti, wd, { slot_type: 'routine', routine_id: routine.id });
    setRoutineNames((prev) => ({ ...prev, [routine.id]: routine.title }));
  };

  // Create/edit-routine modal, opened from a day's routine picker
  const [routineDialog, setRoutineDialog] = useState<{
    ti: number;
    wd: number;
    routineId: string | null;
  } | null>(null);

  const openCreateRoutine = (ti: number, wd: number) =>
    setRoutineDialog({ ti, wd, routineId: null });
  const openEditRoutine = (ti: number, wd: number, routineId: string) =>
    setRoutineDialog({ ti, wd, routineId });

  const handleRoutineSaved = (routine: Pick<Routine, 'id' | 'title'>) => {
    if (!routineDialog) return;
    handleRoutineSelect(routineDialog.ti, routineDialog.wd, routine);
  };

  const hasAtLeastOneRoutine = templates.some((tpl) =>
    Object.values(tpl.days).some((d) => d.slot_type === 'routine' && d.routine_id),
  );

  const atMaxWeeks = templates.length >= MAX_WEEKS;
  const canSave = title.trim().length > 0 && templates.length > 0 && hasAtLeastOneRoutine;

  const buildPayload = (): ProgramPayload => ({
    title: title.trim(),
    description: description.trim() || undefined,
    duration_weeks: templates.length,
    week_templates: templates.map((tpl) => ({
      label: tpl.label.trim() || undefined,
      ...(tpl.load_modifier_percent != null
        ? { load_modifier_percent: tpl.load_modifier_percent }
        : {}),
      ...(tpl.is_deload ? { is_deload: true } : {}),
      days: Object.entries(tpl.days)
        .filter(([, d]) => !!d.routine_id || !!d.notes.trim())
        .map(([wd, d]) => {
          // Training tab without a routine → save as rest day so the note is preserved
          const hasRoutine = d.slot_type === 'routine' && !!d.routine_id;
          return {
            weekday: Number(wd),
            slot_type: hasRoutine ? 'routine' : 'rest',
            ...(hasRoutine ? { routine_id: d.routine_id! } : {}),
            ...(d.notes.trim() ? { notes: d.notes.trim() } : {}),
          };
        }),
    })),
  });

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const payload = buildPayload();
      if (isEdit && program) {
        await updateProgram(program.id, payload, locale);
        toast.success(t('program_updated_successfully'));
      } else {
        await createProgram(payload, locale);
        toast.success(t('program_created_successfully'));
      }
      router.push('/programs');
    } catch {
      toast.error(isEdit ? t('failed_to_update_program') : t('failed_to_create_program'));
      setSaving(false);
    }
  };

  return (
    <motion.div
      className="flex flex-col h-full overflow-auto"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex-1 p-4 md:p-6 space-y-6 max-w-5xl w-full mx-auto">
        <motion.div variants={itemVariants}>
          <PageHeader
            title={isEdit ? t('edit_program_title') : t('create_program_title')}
            description={isEdit ? t('edit_program_description') : t('create_program_description')}
          />
        </motion.div>

        {isEdit && (
          <motion.div variants={itemVariants}>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground cursor-default w-fit">
                  <Info className="h-3.5 w-3.5 text-amber-500" />
                  <span>{t('edit_program_warning_short')}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs">
                <p>{t('edit_program_warning')}</p>
              </TooltipContent>
            </Tooltip>
          </motion.div>
        )}

        {/* Program info card */}
        <motion.div
          variants={itemVariants}
          className="rounded-xl border border-border/60 bg-card shadow-card overflow-hidden"
        >
          <div className="h-1 bg-gradient-to-r from-primary via-primary/70 to-[#16b8b0]" />
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="program-title"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
              >
                {t('program_title_label')}
              </Label>
              <Input
                id="program-title"
                placeholder={t('program_title_placeholder')}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="h-11 rounded-xl bg-secondary/50 border-border focus:bg-card transition-colors"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="program-description"
                className="text-xs font-medium text-muted-foreground uppercase tracking-wide"
              >
                {t('description_label')}
              </Label>
              <Textarea
                id="program-description"
                placeholder={t('description_placeholder')}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="resize-none rounded-xl bg-secondary/50 border-border focus:bg-card transition-colors"
              />
            </div>
          </div>
        </motion.div>

        {/* Weekly schedule */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between px-0.5">
            <p className="text-[15px] font-medium text-foreground">{t('weekly_schedule')}</p>
            <span className="inline-flex items-center gap-1 bg-secondary/60 rounded-full px-3 py-1 text-[13px] tabular-nums">
              <span className="font-medium text-foreground">{templates.length}</span>
              <span className="text-muted-foreground">/ {MAX_WEEKS}</span>
            </span>
          </div>

          {/* Periodization overview strip */}
          {templates.length > 1 && (
            <div className="flex flex-wrap gap-1.5 px-0.5">
              {templates.map((tpl, i) => {
                const m = tpl.load_modifier_percent;
                const isDeload = tpl.is_deload;
                const negative = m != null && m < 0;
                const positive = m != null && m > 0;
                return (
                  <div
                    key={i}
                    title={tpl.label || t('week_n', { n: i + 1 })}
                    className={cn(
                      'flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border select-none',
                      isDeload || negative
                        ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                        : positive
                          ? 'bg-primary/8 text-primary border-primary/20'
                          : 'bg-secondary/60 text-muted-foreground border-border/50',
                    )}
                  >
                    <span className="tabular-nums">{i + 1}</span>
                    {isDeload && <span className="opacity-60 text-[9px]">{t('deload_short')}</span>}
                    {!isDeload && m != null && m !== 0 && (
                      <span className="opacity-60 text-[9px]">
                        {m > 0 ? '+' : ''}
                        {m}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {templates.map((tpl, ti) => (
            <WeekTemplateCard
              key={ti}
              ti={ti}
              tpl={tpl}
              totalTemplates={templates.length}
              locale={locale}
              t={t}
              routineNames={routineNames}
              selectedDay={selectedDay}
              onToggleDay={toggleDay}
              onSetDay={setDay}
              onLabelChange={setTemplateLabel}
              onOptionsChange={setTemplateOptions}
              onRemove={removeTemplate}
              onMoveUp={moveTemplateUp}
              onMoveDown={moveTemplateDown}
              onCopy={copyTemplate}
              onRoutineSelect={handleRoutineSelect}
              onCreateRoutine={openCreateRoutine}
              onEditRoutine={openEditRoutine}
            />
          ))}

          <button
            type="button"
            onClick={addTemplate}
            disabled={atMaxWeeks}
            className={cn(
              'group w-full flex items-center justify-center gap-2 py-3.5 rounded-xl border-2 border-dashed transition-all duration-200 text-sm font-medium',
              atMaxWeeks
                ? 'border-border/40 text-muted-foreground/40 cursor-not-allowed'
                : 'border-border hover:border-primary/50 hover:bg-primary/[0.03] text-muted-foreground hover:text-primary cursor-pointer',
            )}
          >
            <Plus
              className={cn(
                'h-4 w-4 transition-transform duration-200',
                !atMaxWeeks && 'group-hover:rotate-90',
              )}
            />
            {atMaxWeeks ? t('max_weeks_reached') : t('add_week')}
          </button>
        </motion.div>

        {/* Actions */}
        <motion.div variants={itemVariants} className="flex items-center justify-between pb-8">
          <Button
            variant="ghost"
            onClick={() => router.push('/programs')}
            disabled={saving}
            className="rounded-full"
          >
            {t('back_to_programs')}
          </Button>
          <Button
            variant="primary"
            onClick={handleSave}
            disabled={!canSave || saving}
            className="min-w-[140px] rounded-full"
          >
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {saving ? t('saving') : t('save_program')}
          </Button>
        </motion.div>
      </div>

      <RoutineEditorDialog
        open={!!routineDialog}
        onOpenChange={(open) => !open && setRoutineDialog(null)}
        routineId={routineDialog?.routineId}
        onSaved={handleRoutineSaved}
      />
    </motion.div>
  );
}

interface WeekTemplateCardProps {
  ti: number;
  tpl: WeekTemplateForm;
  totalTemplates: number;
  locale: string;
  t: ReturnType<typeof useTranslations>;
  routineNames: Record<string, string>;
  selectedDay: { ti: number; wd: number } | null;
  onToggleDay: (ti: number, wd: number) => void;
  onSetDay: (ti: number, wd: number, update: Partial<ProgramDayForm>) => void;
  onLabelChange: (ti: number, label: string) => void;
  onOptionsChange: (
    ti: number,
    opts: { load_modifier_percent?: number | null; is_deload?: boolean },
  ) => void;
  onRemove: (ti: number) => void;
  onMoveUp: (ti: number) => void;
  onMoveDown: (ti: number) => void;
  onCopy: (ti: number) => void;
  onRoutineSelect: (ti: number, wd: number, routine: Pick<Routine, 'id' | 'title'>) => void;
  onCreateRoutine: (ti: number, wd: number) => void;
  onEditRoutine: (ti: number, wd: number, routineId: string) => void;
}

// Labels and descriptions live in messages under Programs.modifier_<key> / modifier_<key>_desc.
const MODIFIER_PRESETS = [
  { key: 'deload', value: -25 },
  { key: 'light', value: -10 },
  { key: 'standard', value: 0 },
  { key: 'intensify', value: 5 },
  { key: 'peak', value: 10 },
] as const;

function WeekTemplateCard({
  ti,
  tpl,
  totalTemplates,
  locale,
  t,
  routineNames,
  selectedDay,
  onToggleDay,
  onSetDay,
  onLabelChange,
  onOptionsChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  onCopy,
  onRoutineSelect,
  onCreateRoutine,
  onEditRoutine,
}: WeekTemplateCardProps) {
  const [modifierPopoverOpen, setModifierPopoverOpen] = useState(false);
  const [customModifier, setCustomModifier] = useState('');

  const openDay = selectedDay?.ti === ti ? selectedDay.wd : null;
  const trainingDayCount = Object.values(tpl.days).filter(
    (d) => d.slot_type === 'routine' && d.routine_id,
  ).length;

  const modifier = tpl.load_modifier_percent;
  const isDeload = tpl.is_deload;
  const hasModifier = modifier != null && modifier !== 0;
  const modifierSign = modifier != null && modifier > 0 ? '+' : '';

  const handlePresetClick = (value: number) => {
    onOptionsChange(ti, {
      load_modifier_percent: value === 0 ? null : value,
      is_deload: value === -25,
    });
    setCustomModifier('');
  };

  const handleCustomModifier = (raw: string) => {
    setCustomModifier(raw);
    const n = parseInt(raw, 10);
    if (!raw.trim() || raw === '-') {
      onOptionsChange(ti, { load_modifier_percent: null });
    } else if (!isNaN(n) && n >= -100 && n <= 100) {
      onOptionsChange(ti, { load_modifier_percent: n === 0 ? null : n });
    }
  };

  return (
    <div className="rounded-xl border border-border/60 bg-card overflow-hidden shadow-card">
      {/* Header */}
      <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border/60 bg-gradient-to-r from-secondary/60 to-card">
        {totalTemplates > 1 && (
          <span className="flex-none w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
            {ti + 1}
          </span>
        )}
        <Input
          placeholder={t('week_label_placeholder')}
          value={tpl.label}
          onChange={(e) => onLabelChange(ti, e.target.value)}
          className="h-7 text-sm border-0 bg-transparent focus-visible:ring-0 px-0 placeholder:text-muted-foreground/40 flex-1 min-w-0 font-medium"
        />
        {trainingDayCount > 0 && (
          <span className="inline-flex items-center gap-1 bg-primary/10 text-primary rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0 tabular-nums">
            <span className="w-1.5 h-1.5 rounded-full bg-primary flex-none" />
            {t('trainingDaysCount', { count: trainingDayCount })}
          </span>
        )}

        {/* Load modifier badge + popover */}
        <Popover open={modifierPopoverOpen} onOpenChange={setModifierPopoverOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium shrink-0 transition-colors border',
                hasModifier || isDeload
                  ? modifier != null && modifier < 0
                    ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                    : 'bg-primary/10 text-primary border-primary/20'
                  : 'bg-transparent border-border/60 text-muted-foreground/50 hover:text-muted-foreground hover:border-border',
              )}
            >
              {hasModifier || isDeload ? (
                <>
                  {modifier != null && modifier < 0 ? (
                    <TrendingDown className="h-3 w-3" aria-hidden />
                  ) : modifier != null && modifier > 0 ? (
                    <TrendingUp className="h-3 w-3" aria-hidden />
                  ) : null}
                  {isDeload && !hasModifier
                    ? t('modifier_deload')
                    : isDeload
                      ? `${t('modifier_deload')} ${modifierSign}${modifier}%`
                      : `${modifierSign}${modifier}%`}
                </>
              ) : (
                <span className="tabular-nums">%</span>
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-64 p-3 space-y-3" align="end">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t('modifier_title')}
            </p>

            {/* Presets */}
            <div className="flex flex-wrap gap-1.5">
              {MODIFIER_PRESETS.map((preset) => {
                const active =
                  preset.value === 0
                    ? modifier == null || modifier === 0
                    : modifier === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handlePresetClick(preset.value)}
                    className={cn(
                      'px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors',
                      active
                        ? preset.value < 0
                          ? 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                          : preset.value > 0
                            ? 'bg-primary/15 text-primary border-primary/30'
                            : 'bg-secondary text-foreground border-border'
                        : 'bg-transparent text-muted-foreground border-border/60 hover:border-border hover:text-foreground',
                    )}
                  >
                    {preset.value === 0
                      ? t('modifier_standard')
                      : `${preset.value > 0 ? '+' : ''}${preset.value}%`}
                    {preset.value !== 0 && (
                      <span className="ml-1 text-muted-foreground/60 text-[10px]">
                        {t(`modifier_${preset.key}`)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active preset description */}
            {(() => {
              const activePreset = MODIFIER_PRESETS.find((p) =>
                p.value === 0 ? modifier == null || modifier === 0 : modifier === p.value,
              );
              const description = activePreset
                ? t(`modifier_${activePreset.key}_desc`)
                : modifier != null && modifier !== 0
                  ? t('modifier_custom_desc')
                  : null;
              return description ? (
                <p className="text-[11px] text-muted-foreground leading-relaxed">{description}</p>
              ) : null;
            })()}

            {/* Custom input */}
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min={-100}
                max={100}
                placeholder={t('modifier_custom_placeholder')}
                value={customModifier}
                onChange={(e) => handleCustomModifier(e.target.value)}
                className="h-7 text-xs rounded-lg"
              />
            </div>

            {/* Deload toggle */}
            <div className="flex items-center justify-between pt-1 border-t border-border/60">
              <div>
                <p className="text-xs font-medium text-foreground">{t('modifier_mark_deload')}</p>
                <p className="text-[10px] text-muted-foreground">
                  {t('modifier_mark_deload_hint')}
                </p>
              </div>
              <Switch
                checked={isDeload}
                onCheckedChange={(checked) => {
                  const opts: { is_deload: boolean; load_modifier_percent?: number | null } = {
                    is_deload: checked,
                  };
                  if (checked && (modifier == null || modifier === 0))
                    opts.load_modifier_percent = -25;
                  onOptionsChange(ti, opts);
                }}
              />
            </div>
          </PopoverContent>
        </Popover>
        <div className="flex items-center gap-0.5 shrink-0">
          {totalTemplates > 1 && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => onMoveUp(ti)}
                disabled={ti === 0}
                aria-label={t('move_up')}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => onMoveDown(ti)}
                disabled={ti === totalTemplates - 1}
                aria-label={t('move_down')}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground"
            onClick={() => onCopy(ti)}
            aria-label={t('duplicate')}
          >
            <Copy className="h-3.5 w-3.5" />
          </Button>
          {totalTemplates > 1 && (
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive hover:bg-destructive/5"
              onClick={() => onRemove(ti)}
              aria-label={t('remove_week')}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      {/* Day chips */}
      <div className="grid grid-cols-7">
        {DISPLAY_WEEKDAYS.map((wd) => {
          const day = tpl.days[wd];
          const isTraining = day?.slot_type === 'routine' && !!day.routine_id;
          const hasNote = !!day?.notes?.trim();
          const isOpen = openDay === wd;
          const isWeekend = wd === 6 || wd === 0;
          const routineName = isTraining && day?.routine_id ? routineNames[day.routine_id] : null;

          return (
            <button
              key={wd}
              type="button"
              onClick={() => onToggleDay(ti, wd)}
              aria-expanded={isOpen}
              aria-label={`${getDayAbbr(wd, locale)}: ${routineName ?? t('day_rest')}`}
              className={cn(
                'relative flex flex-col items-center gap-1.5 pt-3 pb-3.5 px-1 text-center transition-all duration-150',
                'border-r border-border/60 last:border-r-0',
                isOpen
                  ? 'bg-primary/[0.08]'
                  : isTraining
                    ? 'bg-[#dceffd] dark:bg-[#11324d] hover:brightness-[0.97]'
                    : isWeekend
                      ? 'bg-muted/60 hover:bg-muted/80'
                      : 'hover:bg-secondary/60',
              )}
            >
              {/* Top accent bar */}
              {(isOpen || isTraining) && (
                <span
                  className={cn(
                    'absolute top-0 inset-x-0 h-[3px]',
                    isOpen ? 'bg-primary' : 'bg-primary/40',
                  )}
                  aria-hidden
                />
              )}

              {/* Day label */}
              <span
                className={cn(
                  'text-[11px] font-semibold uppercase tracking-wide leading-none mt-0.5',
                  isOpen
                    ? 'text-primary'
                    : isTraining
                      ? 'text-primary'
                      : isWeekend
                        ? 'text-muted-foreground/50'
                        : 'text-muted-foreground',
                )}
              >
                {getDayAbbr(wd, locale)}
              </span>

              {/* Status dot */}
              <span
                className={cn(
                  'w-2 h-2 rounded-full flex-none transition-colors',
                  isTraining
                    ? 'bg-primary shadow-[0_0_0_3px_rgba(14,93,143,0.15)]'
                    : isOpen
                      ? 'bg-primary/30'
                      : 'bg-border',
                )}
                aria-hidden
              />

              {/* Routine name */}
              <span
                className={cn(
                  'text-[10px] leading-tight line-clamp-2 w-full px-1 min-h-[24px] text-center',
                  isTraining ? 'font-medium text-primary/80' : 'text-transparent select-none',
                )}
              >
                {isTraining ? (routineName ?? '•') : '·'}
              </span>

              {/* Note preview */}
              {hasNote && day?.notes && (
                <span className="text-[10px] leading-tight line-clamp-1 w-full px-1 text-center text-amber-600/80 dark:text-amber-400/70">
                  {day.notes.trim()}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Inline day editor */}
      {openDay !== null && (
        <DayEditor
          ti={ti}
          wd={openDay}
          day={tpl.days[openDay] ?? emptyDay()}
          locale={locale}
          t={t}
          routineNames={routineNames}
          onSetDay={onSetDay}
          onRoutineSelect={onRoutineSelect}
          onCreateRoutine={onCreateRoutine}
          onEditRoutine={onEditRoutine}
          onClose={() => onToggleDay(ti, openDay)}
        />
      )}
    </div>
  );
}

interface DayEditorProps {
  ti: number;
  wd: number;
  day: ProgramDayForm;
  locale: string;
  t: ReturnType<typeof useTranslations>;
  routineNames: Record<string, string>;
  onSetDay: (ti: number, wd: number, update: Partial<ProgramDayForm>) => void;
  onRoutineSelect: (ti: number, wd: number, routine: Pick<Routine, 'id' | 'title'>) => void;
  onCreateRoutine: (ti: number, wd: number) => void;
  onEditRoutine: (ti: number, wd: number, routineId: string) => void;
  onClose: () => void;
}

function DayEditor({
  ti,
  wd,
  day,
  locale,
  t,
  routineNames,
  onSetDay,
  onRoutineSelect,
  onCreateRoutine,
  onEditRoutine,
  onClose,
}: DayEditorProps) {
  const hasRoutine = !!day.routine_id;
  const dayName = new Intl.DateTimeFormat(locale === 'hr' ? 'hr-HR' : 'en-US', {
    weekday: 'long',
  }).format(
    (() => {
      const d = new Date(DAY_ABBR_BASE);
      d.setDate(DAY_ABBR_BASE.getDate() + (wd === 0 ? 6 : wd - 1));
      return d;
    })(),
  );

  return (
    <div className="border-t border-border/60">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 bg-secondary/40 border-b border-border/60">
        <div className="flex items-center gap-2.5">
          {hasRoutine && <span className="w-2 h-2 rounded-full bg-primary flex-none" aria-hidden />}
          <span className="text-[15px] font-medium text-foreground capitalize">{dayName}</span>
          {hasRoutine && routineNames[day.routine_id!] && (
            <span className="inline-flex items-center text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary max-w-[140px]">
              <span className="truncate">{routineNames[day.routine_id!]}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/5 rounded-full gap-1.5"
            onClick={() => {
              onSetDay(ti, wd, { slot_type: 'rest', routine_id: null, notes: '' });
              onClose();
            }}
          >
            <Trash2 className="h-3 w-3" />
            {t('clear_day')}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 rounded-full text-muted-foreground"
            onClick={onClose}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="p-5 space-y-5 bg-background">
        {/* Routine picker */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t('pick_routine')}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 px-2 gap-1 text-xs text-muted-foreground hover:text-primary rounded-full"
              onClick={() => onCreateRoutine(ti, wd)}
            >
              <Plus className="h-3 w-3" />
              {t('create_new_routine')}
            </Button>
          </div>
          {hasRoutine && routineNames[day.routine_id!] && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#dceffd] dark:bg-[#11324d] border border-primary/20">
              <span className="w-2 h-2 rounded-full bg-primary flex-none" aria-hidden />
              <span className="text-sm font-medium text-primary truncate flex-1">
                {routineNames[day.routine_id!]}
              </span>
              <button
                type="button"
                onClick={() => onEditRoutine(ti, wd, day.routine_id!)}
                className="shrink-0 p-1 rounded-full text-primary/50 hover:text-primary hover:bg-primary/10 transition-colors"
                aria-label={t('edit_routine')}
              >
                <Pencil className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onSetDay(ti, wd, { slot_type: 'rest', routine_id: null })}
                className="shrink-0 p-1 rounded-full text-primary/50 hover:text-primary hover:bg-primary/10 transition-colors"
                aria-label={t('remove_routine')}
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}
          <RoutinePicker
            locale={locale}
            t={t}
            selectedId={day.routine_id}
            onSelect={(r) => onRoutineSelect(ti, wd, r)}
          />
        </div>

        {/* Coach note */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              {t('session_note')}
            </span>
            {day.notes.trim() && (
              <span
                className="w-1.5 h-1.5 rounded-full bg-amber-400 dark:bg-amber-500 flex-none"
                aria-hidden
              />
            )}
          </div>
          <Textarea
            placeholder={t('day_notes_placeholder')}
            value={day.notes}
            onChange={(e) => onSetDay(ti, wd, { notes: e.target.value })}
            rows={2}
            className="resize-none text-sm rounded-xl bg-secondary/50 border-border focus:bg-card transition-colors"
          />
        </div>
      </div>
    </div>
  );
}
