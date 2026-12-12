'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Trophy, RefreshCw } from 'lucide-react';
import { getPersonalRecords, getSyncRoutines } from '@/lib/services';
import { containerVariants, itemVariants } from '@/lib/animations';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import type { PersonalRecord, PersonalRecordType } from '@/models/personal-record';
import type { Routine } from '@/models/routine';
import Loading from './loading';
import { formatKg } from '@/lib/calendar-utils';

const RECORD_TYPE_ORDER: PersonalRecordType[] = [
  'heaviest_load',
  'estimated_1rm',
  'best_set_volume',
  'best_session_volume',
  'most_reps',
  'longest_duration',
  'longest_distance',
];

interface ExerciseRecords {
  exerciseTemplateId: string;
  name: string;
  records: PersonalRecord[];
  latestAchievedAt: string;
}

function formatRecordValue(
  record: PersonalRecord,
  t: ReturnType<typeof useTranslations>,
  locale: string,
): string {
  switch (record.record_type) {
    case 'heaviest_load':
    case 'best_set_volume':
    case 'best_session_volume':
    case 'estimated_1rm': {
      return `${formatKg(record.load_in_grams ?? 0, locale)} kg`;
    }
    case 'most_reps':
      return `${record.reps ?? 0} ${t('reps')}`;
    case 'longest_duration': {
      const s = record.duration_in_seconds ?? 0;
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      return h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
        : `${m}:${String(sec).padStart(2, '0')}`;
    }
    case 'longest_distance': {
      const km = (record.distance_in_millimeters ?? 0) / 1_000_000;
      return `${km.toFixed(2)} ${t('km')}`;
    }
    default:
      return '—';
  }
}

function buildNameMap(routines: Routine[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const routine of routines) {
    for (const ex of routine.exercises) {
      if (!map.has(ex.exercise_template_id)) {
        const name = ex.exercise_template?.name ?? ex.exerciseTemplate?.name ?? null;
        if (name) map.set(ex.exercise_template_id, name);
      }
    }
  }
  return map;
}

function groupByExercise(
  records: PersonalRecord[],
  nameMap: Map<string, string>,
  unknownName: string,
): ExerciseRecords[] {
  const byId = new Map<string, PersonalRecord[]>();
  for (const r of records) {
    const list = byId.get(r.exercise_template_id) ?? [];
    list.push(r);
    byId.set(r.exercise_template_id, list);
  }

  return Array.from(byId.entries())
    .map(([id, recs]) => {
      const sorted = [...recs].sort(
        (a, b) =>
          RECORD_TYPE_ORDER.indexOf(a.record_type) - RECORD_TYPE_ORDER.indexOf(b.record_type),
      );
      const latest = recs.reduce(
        (max, r) => (r.achieved_at > max ? r.achieved_at : max),
        recs[0].achieved_at,
      );
      return {
        exerciseTemplateId: id,
        name: nameMap.get(id) ?? unknownName,
        records: sorted,
        latestAchievedAt: latest,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

export default function RecordsPage() {
  const t = useTranslations('Records');
  const locale = useLocale();

  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [recs, rts] = await Promise.all([getPersonalRecords(locale), getSyncRoutines(locale)]);
      setRecords(recs);
      setRoutines(rts);
    } catch {
      setError(t('errorMessage'));
    } finally {
      setIsLoading(false);
    }
  }, [locale, t]);

  useEffect(() => {
    load();
  }, [load]);

  const nameMap = useMemo(() => buildNameMap(routines), [routines]);
  const exerciseRecords = useMemo(
    () => groupByExercise(records, nameMap, t('unknownExercise')),
    [records, nameMap, t],
  );

  if (isLoading) return <Loading />;

  return (
    <motion.div
      className="flex flex-col h-full overflow-auto"
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      <div className="flex-1 p-4 md:p-6 space-y-4">
        <motion.div variants={itemVariants}>
          <PageHeader title={t('title')} description={t('subtitle')} />
        </motion.div>

        {error ? (
          <motion.div
            variants={itemVariants}
            className="flex flex-col items-center justify-center gap-4 py-20 text-center"
          >
            <Trophy className="w-10 h-10 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button variant="outline" size="sm" onClick={load}>
              <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
              {t('retry')}
            </Button>
          </motion.div>
        ) : exerciseRecords.length === 0 ? (
          <motion.div
            variants={itemVariants}
            className="flex flex-col items-center justify-center gap-3 py-20 text-center"
          >
            <Trophy className="w-10 h-10 text-muted-foreground" />
            <p className="font-medium">{t('emptyTitle')}</p>
            <p className="text-sm text-muted-foreground max-w-xs">{t('emptyDescription')}</p>
          </motion.div>
        ) : (
          <motion.div
            variants={itemVariants}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {exerciseRecords.map((ex) => (
              <ExerciseRecordCard
                key={ex.exerciseTemplateId}
                exercise={ex}
                t={t}
                dateLocale={locale === 'hr' ? 'hr-HR' : 'en-US'}
              />
            ))}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

function ExerciseRecordCard({
  exercise,
  t,
  dateLocale,
}: {
  exercise: ExerciseRecords;
  t: ReturnType<typeof useTranslations>;
  dateLocale: string;
}) {
  const achievedDate = new Intl.DateTimeFormat(dateLocale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(exercise.latestAchievedAt));

  return (
    <div className="bg-card border border-border rounded-xl p-4 space-y-3 hover:shadow-sm transition-shadow duration-200">
      <p className="font-medium text-sm leading-tight">{exercise.name}</p>

      <div className="space-y-2">
        {exercise.records.map((record) => (
          <div key={record.id} className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {t(`recordTypes.${record.record_type}`)}
            </span>
            <span
              className="text-xs font-mono font-medium tabular-nums text-[var(--success)]"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatRecordValue(record, t, dateLocale.slice(0, 2))}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[11px] text-muted-foreground/70">
        {t('achievedOn', { date: achievedDate })}
      </p>
    </div>
  );
}
