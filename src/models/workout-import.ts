export interface WorkoutImportError {
  workout_title: string;
  start_time: string;
  error: string;
}

export interface WorkoutImportResult {
  total_workouts: number;
  imported: number;
  skipped_duplicates: number;
  failed: number;
  errors: WorkoutImportError[];
}

export interface ExerciseMapping {
  csv_name: string;
  template_id: string;
}

export interface ExerciseTemplate {
  id: string;
  name: string;
  name_en: string | null;
  name_hr: string | null;
  description: string | null;
  image_url: string | null;
  modality: string | null;
  primary_muscle_groups: string[];
  secondary_muscle_groups: string[];
  equipments: string[];
}
