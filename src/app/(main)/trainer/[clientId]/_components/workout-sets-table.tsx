'use client';

import { Set } from '@/models/routine';
import { useTranslations } from 'next-intl';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';

interface WorkoutSetsTableProps {
  sets: Set[];
}

const SET_TYPE_KEYS: Record<string, string> = {
  'Warm up': 'set_type_warm_up',
  Normal: 'set_type_normal',
  Failure: 'set_type_failure',
  Drop: 'set_type_drop',
};

export function WorkoutSetsTable({ sets }: WorkoutSetsTableProps) {
  const t = useTranslations('ClientDetail');

  const formatLoad = (loadInGrams: number | null | undefined) => {
    if (loadInGrams === null || loadInGrams === undefined) return '-';
    return `${(loadInGrams / 1000).toFixed(1)} kg`;
  };

  const formatDuration = (durationInSeconds: number | null | undefined) => {
    if (durationInSeconds === null || durationInSeconds === undefined) return '-';
    if (durationInSeconds < 60) {
      return `${durationInSeconds} ${t('seconds')}`;
    }
    const minutes = Math.floor(durationInSeconds / 60);
    const seconds = durationInSeconds % 60;
    return seconds > 0
      ? `${minutes}:${seconds.toString().padStart(2, '0')}`
      : `${minutes} ${t('minutes')}`;
  };

  const formatDistance = (distanceInMm: number | null | undefined) => {
    if (distanceInMm === null || distanceInMm === undefined) return '-';
    if (distanceInMm >= 1000000) {
      return `${(distanceInMm / 1000000).toFixed(2)} km`;
    }
    return `${(distanceInMm / 1000).toFixed(0)} m`;
  };

  const getSetTypeBadgeVariant = (type: string) => {
    switch (type) {
      case 'Warm up':
        return 'secondary';
      case 'Failure':
        return 'destructive';
      case 'Drop':
        return 'outline';
      default:
        return 'default';
    }
  };

  if (!sets || sets.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-4">{t('no_sets')}</p>;
  }

  // Determine which columns to show based on data
  const hasLoad = sets.some((s) => s.load_in_grams !== null && s.load_in_grams !== undefined);
  const hasReps = sets.some((s) => s.reps !== null && s.reps !== undefined);
  const hasRpe = sets.some((s) => s.rpe !== null && s.rpe !== undefined);
  const hasDuration = sets.some(
    (s) => s.duration_in_seconds !== null && s.duration_in_seconds !== undefined,
  );
  const hasDistance = sets.some(
    (s) => s.distance_in_millimeters !== null && s.distance_in_millimeters !== undefined,
  );

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-16">{t('set')}</TableHead>
          <TableHead className="w-24">{t('type')}</TableHead>
          {hasLoad && <TableHead>{t('load')}</TableHead>}
          {hasReps && <TableHead>{t('reps')}</TableHead>}
          {hasRpe && <TableHead>{t('rpe')}</TableHead>}
          {hasDuration && <TableHead>{t('duration')}</TableHead>}
          {hasDistance && <TableHead>{t('distance')}</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {sets
          .sort((a, b) => a.index - b.index)
          .map((set, index) => (
            <TableRow key={set.id}>
              <TableCell className="font-medium tabular-nums">{index + 1}</TableCell>
              <TableCell>
                <Badge variant={getSetTypeBadgeVariant(set.type)}>
                  {SET_TYPE_KEYS[set.type] ? t(SET_TYPE_KEYS[set.type]) : set.type}
                </Badge>
              </TableCell>
              {hasLoad && (
                <TableCell className="tabular-nums">{formatLoad(set.load_in_grams)}</TableCell>
              )}
              {hasReps && <TableCell className="tabular-nums">{set.reps ?? '-'}</TableCell>}
              {hasRpe && <TableCell className="tabular-nums">{set.rpe ?? '-'}</TableCell>}
              {hasDuration && (
                <TableCell className="tabular-nums">
                  {formatDuration(set.duration_in_seconds)}
                </TableCell>
              )}
              {hasDistance && (
                <TableCell className="tabular-nums">
                  {formatDistance(set.distance_in_millimeters)}
                </TableCell>
              )}
            </TableRow>
          ))}
      </TableBody>
    </Table>
  );
}
