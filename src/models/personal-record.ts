export type PersonalRecordType =
  | 'heaviest_load'
  | 'best_set_volume'
  | 'best_session_volume'
  | 'estimated_1rm'
  | 'most_reps'
  | 'longest_duration'
  | 'longest_distance';

export interface PersonalRecord {
  id: string;
  exercise_template_id: string;
  record_type: PersonalRecordType;
  load_in_grams?: number | null;
  reps?: number | null;
  duration_in_seconds?: number | null;
  distance_in_millimeters?: number | null;
  workout_id: string;
  set_id?: string | null;
  achieved_at: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// Minimal response shape from POST /workouts/create — only the fields the web uses
export interface WorkoutCreateResponse {
  id: string;
  new_records?: PersonalRecord[];
}
