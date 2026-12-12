import { SetType } from '@/constants/enums';

// Value objects matching Go backend
export type LoadInGrams = number; // Range: 0-1,000,000
export type DistanceInMillimeters = number; // Range: 0-1,000,000,000
export type RPE = number; // Range: 1-10

export type PrescriptionTargetType = 'fixed_weight' | 'rep_range' | 'percent_1rm';

// Set model
export interface Set {
  id: string;
  index: number;
  type: SetType;
  exercise_id: string;
  load_in_grams?: LoadInGrams | null;
  reps?: number | null;
  distance_in_millimeters?: DistanceInMillimeters | null;
  duration_in_seconds?: number | null;
  rpe?: RPE | null;
  // Prescription targets (populated when the routine is part of a program)
  prescription_target_type?: PrescriptionTargetType | null;
  prescribed_weight_in_grams?: number | null;
  prescribed_min_reps?: number | null;
  prescribed_max_reps?: number | null;
  prescribed_percent_1rm?: number | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

// Exercise model
export interface Exercise {
  id: string;
  index: number;
  title: string;
  notes: string;
  rest_seconds?: number | null;
  sets: Set[];
  routine_id?: string | null;
  workout_id?: string | null;
  exercise_template_id: string;
  exercise_template?: {
    id: string;
    name: string;
    description?: string;
    modality?: string;
    primary_muscle_groups?: string[];
    secondary_muscle_groups?: string[];
  } | null;
  exerciseTemplate?: {
    id: string;
    name: string;
    description?: string;
    modality?: string;
    primary_muscle_groups?: string[];
    secondary_muscle_groups?: string[];
  } | null;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

// Routine model
export interface Routine {
  id: string;
  title: string;
  user_id?: string | null; // Owner user (client), null/undefined for templates
  created_by?: string | null; // Creator — trainer ID if assigned by trainer, client ID if self-created
  exercises: Exercise[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

// Workout model
export interface Workout {
  id: string;
  title: string;
  description: string;
  user_id: string; // Owner user (client)
  start_time: string;
  end_time: string;
  exercises: Exercise[];
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

// Create/Update DTOs (without id, timestamps)
export interface CreateSet {
  index: number;
  type: SetType;
  load_in_grams?: number | null;
  reps?: number | null;
  distance_in_millimeters?: number | null;
  duration_in_seconds?: number | null;
  rpe?: number | null;
  prescription_target_type?: PrescriptionTargetType | null;
  prescribed_min_reps?: number | null;
  prescribed_max_reps?: number | null;
  prescribed_percent_1rm?: number | null;
}

export interface CreateExercise {
  index: number;
  title: string;
  notes: string;
  rest_seconds?: number | null;
  exercise_template_id: string;
  sets: CreateSet[];
}

export interface CreateRoutine {
  title: string;
  exercises: CreateExercise[];
}

export interface UpdateRoutine {
  title?: string;
  exercises?: CreateExercise[];
}

export interface CreateWorkout {
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  exercises: CreateExercise[];
  routine_id?: string;
  scheduled_session_id?: string;
}

export interface UpdateWorkout {
  title?: string;
  description?: string;
  start_time?: string;
  end_time?: string;
  exercises?: CreateExercise[];
}
