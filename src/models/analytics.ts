// Trends Analytics — GET /api/v1/analytics/me/trends or /clients/:id/trends

export interface ConsistencyBucket {
  period_start: string;
  period_end: string;
  workouts_count: number;
  active_days: number;
}

export interface WorkloadBucket {
  period_start: string;
  period_end: string;
  session_load: number;
  rolling_baseline: number;
  monotony: number;
  strain: number;
  is_deload?: boolean;
}

export interface StrengthProgressPoint {
  /** ISO 8601 timestamp in the requested timezone. */
  period_start: string;
  /** Nullable — omitted when the top set had no load. */
  top_load_kg: number | null;
  /** Nullable — omitted when the top set had no reps. */
  top_reps: number | null;
}

export interface StrengthProgressSeries {
  exercise_template_id: string;
  exercise_name: string;
  points: StrengthProgressPoint[];
}

export interface ModalitySplitBucket {
  period_start: string;
  period_end: string;
  strength: number;
  cardio: number;
  flexibility: number;
}

export interface IntensityBucket {
  period_start: string;
  period_end: string;
  rpe_mean: number;
  high_intensity_share: number;
  rpe_distribution: Record<string, number>;
}

export interface VariationBucket {
  period_start: string;
  period_end: string;
  monotony: number;
  strain: number;
}

export interface RoutineExecutionBucket {
  period_start: string;
  period_end: string;
  /** Percentage 0–100. Currently = workouts with routine_id ÷ total workouts × 100. */
  ratio: number;
}

export type SignalType =
  | 'overtraining'
  | 'load_spike'
  | 'undertraining'
  | 'inconsistent'
  | 'high_intensity'
  | 'intensity_drift'
  | 'plateauing'
  | 'low_adherence'
  | 'recovery_concern'
  | 'milestone'
  | 'positive_momentum'
  | 'consistency_drop'
  | 'progression_plateau';

export type SignalSeverity = 'low' | 'medium' | 'high';

export interface Signal {
  type: SignalType;
  message: string;
  severity: SignalSeverity;
}

export interface TrendsResponse {
  consistency: ConsistencyBucket[];
  workload: WorkloadBucket[];
  strength_progress: StrengthProgressSeries[];
  modality_split: ModalitySplitBucket[];
  intensity: IntensityBucket[];
  variation: VariationBucket[];
  routine_execution: RoutineExecutionBucket[];
  signals: Signal[];
}

export type TrendsGranularity = 'day' | 'week' | 'month';

// Readiness — GET /api/v1/analytics/me/readiness or /clients/:id/readiness

export interface ReadinessEntry {
  id: string;
  sleep_quality: number;
  soreness_level: number;
  stress_level: number;
  energy_level: number;
  notes: string;
  recorded_at: string;
}

// Body Metrics — GET /api/v1/analytics/clients/:id/body-metrics

export interface BodyMetricEntry {
  id: string;
  client_id?: string;
  recorded_by?: string;
  recorded_at: string;
  weight_in_grams: number;
  waist_millimeters?: number | null;
  hip_millimeters?: number | null;
  body_fat_percent?: number | null;
  notes?: string | null;
}

// Goal Phases — GET /api/v1/analytics/clients/:id/goal-phases

export interface GoalPhaseEntry {
  id: string;
  phase: 'bulking' | 'cutting' | 'maintenance';
  started_at: string;
  ended_at?: string | null;
}
