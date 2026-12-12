/**
 * Maps app MuscleGroup enum values to react-body-highlighter muscle names.
 */
import type { Muscle, IExerciseData } from 'react-body-highlighter';

export const HIGHLIGHTER_TO_APP: Record<string, string> = {
  abs: 'abdominals',
  'front-deltoids': 'shoulders',
  'back-deltoids': 'shoulders',
  biceps: 'biceps',
  triceps: 'triceps',
  forearm: 'forearms',
  quadriceps: 'quadriceps',
  hamstring: 'hamstrings',
  calves: 'calves',
  gluteal: 'glutes',
  abductors: 'abductors',
  adductor: 'adductors',
  'upper-back': 'upper_back',
  trapezius: 'traps',
  'lower-back': 'lower_back',
  chest: 'chest',
  neck: 'neck',
};

const MUSCLE_MAP: Record<string, Muscle[]> = {
  abdominals: ['abs'],
  shoulders: ['front-deltoids', 'back-deltoids'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  forearms: ['forearm'],
  quadriceps: ['quadriceps'],
  hamstrings: ['hamstring'],
  calves: ['calves'],
  glutes: ['gluteal'],
  abductors: ['abductors'],
  adductors: ['adductor'],
  lats: ['upper-back'],
  upper_back: ['upper-back'],
  traps: ['trapezius'],
  lower_back: ['lower-back'],
  chest: ['chest'],
  neck: ['neck'],
  // No visual mapping
  cardio: [],
  full_body: [],
  other: [],
};

function mapMuscleGroup(group: string): Muscle[] {
  return MUSCLE_MAP[group] ?? [];
}

/**
 * Builds heatmap data for react-body-highlighter from per-muscle intensity levels (1–5).
 * Each unique level becomes one IExerciseData entry so the library renders a gradient.
 */
export function buildMuscleHeatmapData(
  items: Array<{ muscle: string; level: number }>,
): IExerciseData[] {
  const levelMap = new Map<number, Muscle[]>();

  for (const { muscle, level } of items) {
    const muscles = MUSCLE_MAP[muscle] ?? [];
    if (muscles.length === 0) continue;
    const existing = levelMap.get(level) ?? [];
    existing.push(...muscles);
    levelMap.set(level, existing);
  }

  return Array.from(levelMap.entries()).map(([level, muscles]) => ({
    name: `Level-${level}`,
    muscles: [...new Set(muscles)] as Muscle[],
    frequency: level,
  }));
}

/**
 * Builds data arrays for react-body-highlighter's anterior and posterior models.
 * Primary muscles get frequency=2 (brighter), secondary get frequency=1 (lighter).
 * Primary takes precedence if a muscle appears in both.
 */
export function buildHighlighterData(
  primaryGroups: string[],
  secondaryGroups: string[],
): { anterior: IExerciseData[]; posterior: IExerciseData[] } {
  const primaryMuscles = new Set(primaryGroups.flatMap(mapMuscleGroup));
  const secondaryMuscles = new Set(
    secondaryGroups.flatMap(mapMuscleGroup).filter((m) => !primaryMuscles.has(m)),
  );

  const data: IExerciseData[] = [];
  if (primaryMuscles.size > 0) {
    data.push({ name: 'Primary', muscles: [...primaryMuscles], frequency: 2 });
  }
  if (secondaryMuscles.size > 0) {
    data.push({ name: 'Secondary', muscles: [...secondaryMuscles], frequency: 1 });
  }

  // Both views get the same data — the library only renders muscles visible on each side
  return { anterior: data, posterior: data };
}
