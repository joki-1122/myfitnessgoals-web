'use client';

import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  importWorkoutsFromCSV,
  previewWorkoutsImport,
  searchExerciseTemplates,
} from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import type {
  WorkoutImportResult,
  WorkoutImportError,
  ExerciseTemplate,
  ExerciseMapping,
} from '@/models/workout-import';
import { ExerciseTemplateCombobox } from './exercise-template-combobox';
import {
  Upload,
  Loader2,
  CheckCircle,
  AlertCircle,
  FileText,
  RotateCcw,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';

type DialogState = 'idle' | 'loading' | 'mapping' | 'preview' | 'importing' | 'done';
type MappingEntry = { template_id: string; template_name: string };

interface ImportWorkoutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024;

function parseCSVRow(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'; // escaped double-quote ("") → literal "
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

async function extractCSVExerciseNames(file: File): Promise<string[]> {
  const raw = await file.text();
  // Normalize Windows (CRLF) and old Mac (CR) line endings so header detection works
  const text = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  const lines = text.split('\n');
  if (lines.length < 2) return [];
  const headers = parseCSVRow(lines[0]);
  const exerciseIdx = headers.indexOf('exercise_title');
  if (exerciseIdx === -1) return [];
  const names = new Set<string>();
  for (let i = 1; i < lines.length; i++) {
    const name = parseCSVRow(lines[i])[exerciseIdx]?.trim();
    if (name) names.add(name);
  }
  return [...names].sort();
}

function extractExerciseName(error: string): string | null {
  return error.match(/'([^']+)' not found/)?.[1] ?? null;
}

export function ImportWorkoutsDialog({ open, onOpenChange }: ImportWorkoutsDialogProps) {
  const t = useTranslations('Settings');
  const locale = useLocale();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<DialogState>('idle');
  const [loadingMessage, setLoadingMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  // All exercise names found in the CSV — drives the mapping UI
  const [csvExerciseNames, setCsvExerciseNames] = useState<string[]>([]);
  // Errors from any dry run — used for fix indicators on the confirmation screen
  const [lastDryRunErrors, setLastDryRunErrors] = useState<WorkoutImportError[]>([]);
  const [previewResult, setPreviewResult] = useState<WorkoutImportResult | null>(null);
  const [mappings, setMappings] = useState<Record<string, MappingEntry | undefined>>({});
  const [result, setResult] = useState<WorkoutImportResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const mappedCount = csvExerciseNames.filter((n) => mappings[n] !== undefined).length;

  const buildMappingsList = (): ExerciseMapping[] =>
    Object.entries(mappings)
      .filter(([, v]) => v !== undefined)
      .map(([csv_name, v]) => ({ csv_name, template_id: v!.template_id }));

  const isErrorFixed = (err: WorkoutImportError) => {
    const name = extractExerciseName(err.error);
    return name !== null && mappings[name] !== undefined;
  };

  const reset = () => {
    setState('idle');
    setLoadingMessage('');
    setFile(null);
    setCsvExerciseNames([]);
    setLastDryRunErrors([]);
    setPreviewResult(null);
    setMappings({});
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    reset();
    onOpenChange(false);
  };

  // ── Step 1: Parse CSV + first dry run in parallel ────────────────────────
  const processFile = async (csvFile: File) => {
    if (!csvFile.name.endsWith('.csv')) {
      toast.error(t('import_invalid_type'));
      return;
    }
    if (csvFile.size > MAX_FILE_SIZE) {
      toast.error(t('import_file_too_large'));
      return;
    }

    setFile(csvFile);
    setLoadingMessage(t('import_previewing'));
    setState('loading');

    try {
      const [exerciseNames, dryRunRes] = await Promise.all([
        extractCSVExerciseNames(csvFile),
        previewWorkoutsImport(csvFile, locale),
      ]);

      setCsvExerciseNames(exerciseNames);
      setLastDryRunErrors(dryRunRes.data.errors);

      if (dryRunRes.data.errors.length === 0) {
        setPreviewResult(dryRunRes.data);
        setState('preview');
      } else {
        // Auto-match CSV exercise names against the template database
        const autoMappings: Record<string, MappingEntry | undefined> = {};
        if (exerciseNames.length > 0) {
          const searchResults = await Promise.allSettled(
            exerciseNames.map((name) => searchExerciseTemplates(name, 'en', 1, 20)),
          );
          exerciseNames.forEach((name, idx) => {
            const nameLower = name.trim().toLowerCase();
            const result = searchResults[idx];
            if (result.status !== 'fulfilled') return;
            const match = (result.value.data.items ?? []).find(
              (tmpl) =>
                (tmpl.name_en ?? '').trim().toLowerCase() === nameLower ||
                (tmpl.name_hr ?? '').trim().toLowerCase() === nameLower,
            );
            if (match) {
              autoMappings[name] = { template_id: match.id, template_name: match.name };
            }
          });
        }
        setMappings(autoMappings);
        setState('mapping');
      }
    } catch (error) {
      setState('idle');
      setFile(null);
      toast.error(getToastErrorMessage(error));
    }
  };

  // ── Step 3: Second dry run with mappings → confirmation ──────────────────
  const handleConfirmMappings = async () => {
    if (!file) return;
    setLoadingMessage(t('import_validating'));
    setState('loading');

    try {
      const res = await previewWorkoutsImport(file, locale, buildMappingsList());
      setLastDryRunErrors(res.data.errors);
      setPreviewResult(res.data);
      setState('preview');
    } catch (error) {
      setState('mapping');
      toast.error(getToastErrorMessage(error));
    }
  };

  // ── Step 4: Real import ──────────────────────────────────────────────────
  const handleImport = async () => {
    if (!file) return;
    setState('importing');

    try {
      const res = await importWorkoutsFromCSV(file, locale, buildMappingsList());
      setResult(res.data);
      setState('done');
    } catch (error) {
      setState('preview');
      toast.error(getToastErrorMessage(error));
    }
  };

  const setMapping = (csvName: string, templateId: string, templateName: string) =>
    setMappings((prev) => ({
      ...prev,
      [csvName]: { template_id: templateId, template_name: templateName },
    }));

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) processFile(f);
  };

  return (
    <Dialog open={open} onOpenChange={state === 'importing' ? undefined : handleClose}>
      <DialogContent className="sm:max-w-xl flex flex-col gap-0 max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-primary" />
            {t('import_workouts_title')}
          </DialogTitle>
          {state === 'idle' && (
            <DialogDescription>{t('import_workouts_description')}</DialogDescription>
          )}
          {state === 'mapping' && (
            <DialogDescription>
              {t('import_mapping_exercises_description', { count: csvExerciseNames.length })}
            </DialogDescription>
          )}
          {state === 'preview' && previewResult && (
            <DialogDescription>
              {t('import_preview_description', { total: previewResult.total_workouts })}
            </DialogDescription>
          )}
        </DialogHeader>

        {/* ── Idle — file picker ───────────────────────────────────────────── */}
        {state === 'idle' && (
          <div className="mt-2 space-y-4">
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onClick={() => fileInputRef.current?.click()}
              className={`
                flex flex-col items-center justify-center gap-3 p-10 rounded-xl border-2 border-dashed cursor-pointer transition-colors
                ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-muted/50'}
              `}
            >
              <div className="p-3 rounded-full bg-primary/10">
                <FileText className="w-7 h-7 text-primary" />
              </div>
              <div className="text-center">
                <p className="font-light text-foreground">{t('import_drag_drop')}</p>
                <p className="text-sm text-muted-foreground mt-1">{t('import_file_hint')}</p>
              </div>
              <Button type="button" variant="outline" size="sm" className="mt-1">
                {t('import_select_file')}
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />
            <div className="flex justify-end">
              <Button variant="ghost" onClick={handleClose}>
                {t('Cancel')}
              </Button>
            </div>
          </div>
        )}

        {/* ── Loading spinner ──────────────────────────────────────────────── */}
        {state === 'loading' && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">{loadingMessage}</p>
          </div>
        )}

        {/* ── Importing spinner ────────────────────────────────────────────── */}
        {state === 'importing' && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-10 h-10 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">{t('import_uploading')}</p>
          </div>
        )}

        {/* ── Mapping — all CSV exercises shown at once ────────────────────── */}
        {state === 'mapping' && (
          <div className="mt-4 flex flex-col gap-4">
            <div className="overflow-y-auto max-h-[calc(90vh-220px)] pr-1 space-y-2">
              {csvExerciseNames.map((csvName) => {
                const selected = mappings[csvName];
                return (
                  <div
                    key={csvName}
                    className={`space-y-2 p-3 rounded-lg border transition-colors ${
                      selected ? 'bg-muted/40 border-border/50' : 'bg-warning/5 border-warning/30'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="font-mono text-xs shrink-0">
                        CSV
                      </Badge>
                      <span className="font-normal text-sm text-foreground">{csvName}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                      {selected ? (
                        <span className="text-sm text-success font-medium flex items-center gap-1 min-w-0">
                          <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" />
                          <span className="truncate">{selected.template_name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-warning font-medium">
                          {t('import_not_mapped')}
                        </span>
                      )}
                    </div>
                    <ExerciseTemplateCombobox
                      selectedId={selected?.template_id ?? null}
                      selectedName={selected?.template_name ?? null}
                      onSelect={(tmpl: ExerciseTemplate) => setMapping(csvName, tmpl.id, tmpl.name)}
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-1 flex-shrink-0">
              {mappedCount < csvExerciseNames.length ? (
                <p className="text-xs text-warning font-medium flex-1">
                  {t('import_mapped_count', {
                    mapped: mappedCount,
                    total: csvExerciseNames.length,
                  })}
                  {' — '}
                  {t('import_unmapped_warning', { count: csvExerciseNames.length - mappedCount })}
                </p>
              ) : (
                <p className="text-xs text-success font-medium flex-1">
                  {t('import_mapped_count', {
                    mapped: mappedCount,
                    total: csvExerciseNames.length,
                  })}
                </p>
              )}
              <Button variant="ghost" onClick={handleClose}>
                {t('Cancel')}
              </Button>
              <Button onClick={handleConfirmMappings}>{t('import_preview_button')}</Button>
            </div>
          </div>
        )}

        {/* ── Preview — confirmation before real import ────────────────────── */}
        {state === 'preview' && previewResult && (
          <div className="mt-4 overflow-y-auto max-h-[calc(90vh-120px)] flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <StatCard label={t('import_total')} value={previewResult.total_workouts} />
              <StatCard
                label={t('import_will_import')}
                value={
                  previewResult.total_workouts -
                  previewResult.failed -
                  previewResult.skipped_duplicates
                }
                variant={previewResult.failed === 0 ? 'success' : undefined}
              />
              <StatCard label={t('import_skipped')} value={previewResult.skipped_duplicates} />
              <StatCard
                label={t('import_failed')}
                value={previewResult.failed}
                variant={previewResult.failed > 0 ? 'error' : undefined}
              />
            </div>

            {previewResult.failed === 0 && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-success/10 border border-success/20">
                <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />
                <p className="text-sm text-success font-normal">{t('import_preview_all_ready')}</p>
              </div>
            )}

            {lastDryRunErrors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-normal text-foreground">
                  {t('import_workouts_will_fail', { count: lastDryRunErrors.length })}
                </p>
                <div className="rounded-lg border border-border overflow-hidden">
                  <div className="overflow-y-auto max-h-[260px] divide-y divide-border">
                    {lastDryRunErrors.map((err, i) => {
                      const fixed = isErrorFixed(err);
                      return (
                        <div
                          key={i}
                          className={`flex items-start gap-2.5 px-3 py-2.5 ${fixed ? 'opacity-40' : ''}`}
                        >
                          {fixed ? (
                            <CheckCircle className="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
                          ) : (
                            <AlertCircle className="w-4 h-4 text-error flex-shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-normal text-sm text-foreground">
                                {err.workout_title}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {err.start_time}
                              </span>
                            </div>
                            <p
                              className={`text-xs mt-0.5 ${fixed ? 'line-through text-muted-foreground' : 'text-error'}`}
                            >
                              {err.error}
                            </p>
                          </div>
                          {fixed && (
                            <Badge className="text-[10px] bg-success/10 text-success border-success/30 shrink-0">
                              {t('import_error_fixed')}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              {csvExerciseNames.length > 0 && (
                <Button variant="outline" onClick={() => setState('mapping')} className="gap-2">
                  <ArrowLeft className="w-4 h-4" />
                  {t('import_back_to_mapping')}
                </Button>
              )}
              <Button onClick={handleImport} className="flex-1">
                {t('import_action', { total: previewResult.total_workouts })}
              </Button>
            </div>
          </div>
        )}

        {/* ── Done — final results ─────────────────────────────────────────── */}
        {state === 'done' && result && (
          <div className="mt-2 space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <StatCard label={t('import_total')} value={result.total_workouts} />
              <StatCard label={t('import_imported')} value={result.imported} variant="success" />
              <StatCard label={t('import_skipped')} value={result.skipped_duplicates} />
              <StatCard
                label={t('import_failed')}
                value={result.failed}
                variant={result.failed > 0 ? 'error' : undefined}
              />
            </div>

            <div className="flex items-center gap-2">
              {result.failed === 0 ? (
                <>
                  <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                  <p className="text-sm text-success font-medium">
                    {result.imported === result.total_workouts
                      ? t('import_all_success')
                      : t('import_partial_success')}
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-warning flex-shrink-0" />
                  <p className="text-sm text-warning font-medium">{t('import_partial_success')}</p>
                </>
              )}
            </div>

            {result.errors.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-normal text-foreground">{t('import_errors_title')}</p>
                <div className="rounded-lg border border-border overflow-hidden">
                  <div className="overflow-y-auto max-h-[260px]">
                    <table className="w-full text-sm">
                      <thead className="bg-muted/60 sticky top-0">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium text-muted-foreground">
                            {t('import_error_workout')}
                          </th>
                          <th className="text-left px-3 py-2 font-medium text-muted-foreground">
                            {t('import_error_time')}
                          </th>
                          <th className="text-left px-3 py-2 font-medium text-muted-foreground">
                            {t('import_error_reason')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {result.errors.map((err, i) => (
                          <tr key={i} className="bg-background">
                            <td className="px-3 py-2 font-normal text-foreground whitespace-nowrap">
                              {err.workout_title}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                              {err.start_time}
                            </td>
                            <td className="px-3 py-2 text-error">{err.error}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3 pt-1">
              <Button variant="outline" onClick={reset} className="gap-2">
                <RotateCcw className="w-4 h-4" />
                {t('import_another')}
              </Button>
              <Button onClick={handleClose} className="flex-1">
                {t('Done')}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StatCard({
  label,
  value,
  variant,
}: {
  label: string;
  value: number;
  variant?: 'success' | 'error';
}) {
  const colorClass =
    variant === 'success' ? 'text-success' : variant === 'error' ? 'text-error' : 'text-foreground';
  return (
    <div className="rounded-lg bg-muted/50 p-4">
      <p className="text-xs text-muted-foreground mb-1">{label}</p>
      <p className={`text-2xl font-light ${colorClass}`}>{value}</p>
    </div>
  );
}
