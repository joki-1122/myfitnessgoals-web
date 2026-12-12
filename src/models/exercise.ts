// models/exercise.ts
// This represents ExerciseTemplate from the backend

import { ExerciseModality } from '@/constants/enums';

// Non-admin create/update (trainer/client) — backend copies to both language columns internally
export type CreateExerciseTemplate = {
  name: string;
  description: string;
  link?: string;
  modality: ExerciseModality;
  primary_muscle_groups: string[];
  secondary_muscle_groups: string[];
  equipments: string[];
};

// Read shape returned from the API — name/description already resolved to the user's language
export type ExerciseTemplate = {
  id: string;
  name: string;
  name_en: string;
  name_hr: string;
  description: string;
  image_url: string | null;
  link?: string;
  modality: ExerciseModality;
  primary_muscle_groups: string[];
  secondary_muscle_groups: string[];
  equipments: string[];
  created_by?: string | null;
};

// For update: needs id + write fields
export type UpdateExerciseTemplate = { id: string } & CreateExerciseTemplate;

// Admin create/update type — all four language fields required
export type AdminCreateExerciseTemplate = {
  name_en: string;
  name_hr: string;
  description_en: string;
  description_hr: string;
  link?: string;
  modality: ExerciseModality;
  primary_muscle_groups: string[];
  secondary_muscle_groups: string[];
  equipments: string[];
};

// Admin read type — returns all language fields (not localized)
export type AdminExerciseTemplate = {
  id: string;
  name_en: string;
  name_hr: string;
  description_en: string;
  description_hr: string;
  image_url: string | null;
  link?: string;
  modality: ExerciseModality;
  primary_muscle_groups: string[];
  secondary_muscle_groups: string[];
  equipments: string[];
  created_at: string;
  updated_at: string;
};

// Legacy exports for backwards compatibility
export type CreateExercise = CreateExerciseTemplate;
export type Exercise = ExerciseTemplate;
