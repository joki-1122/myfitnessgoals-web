import { z } from 'zod';
import { SetType } from '@/constants/enums';

// Set schema
export const setSchema = z.object({
  index: z.number().int().min(0),
  type: z.nativeEnum(SetType),
  load_in_grams: z.number().int().min(0).max(1_000_000).nullable().optional(),
  reps: z.number().int().min(0).max(999).nullable().optional(),
  distance_in_millimeters: z.number().int().min(0).max(1_000_000_000).nullable().optional(),
  duration_in_seconds: z.number().int().min(0).max(86400).nullable().optional(), // Max 24 hours
  rpe: z.number().int().min(1).max(10).nullable().optional(),
});

// Exercise schema
export const exerciseSchema = z.object({
  index: z.number().int().min(0),
  title: z.string().min(1, 'Exercise title is required').max(200),
  notes: z.string().max(1000).default(''),
  rest_seconds: z.number().int().min(0).max(3600).nullable().optional(), // Max 60 minutes
  exercise_template_id: z.string().uuid('Invalid exercise template'),
  sets: z.array(setSchema).default([]),
});

// Routine schema
export const routineSchema = z.object({
  title: z.string().min(1, 'Routine title is required').max(200),
  exercises: z.array(exerciseSchema).default([]),
});

// Form schemas (for react-hook-form)
export const setFormSchema = z.object({
  type: z.nativeEnum(SetType),
  load_in_grams: z.coerce.number().int().min(0).max(1_000_000).nullable().optional(),
  reps: z.coerce.number().int().min(0).max(999).nullable().optional(),
  distance_in_millimeters: z.coerce.number().int().min(0).max(1_000_000_000).nullable().optional(),
  duration_in_seconds: z.coerce.number().int().min(0).max(86400).nullable().optional(),
  rpe: z.coerce.number().int().min(1).max(10).nullable().optional(),
});

export const exerciseFormSchema = z.object({
  title: z.string().min(1, 'Exercise title is required').max(200),
  notes: z.string().max(1000).optional().default(''),
  rest_seconds: z.coerce.number().int().min(0).max(3600).nullable().optional(),
});

export const routineFormSchema = z.object({
  title: z.string().min(1, 'Routine title is required').max(200),
});

// Type exports
export type SetFormData = z.infer<typeof setFormSchema>;
export type ExerciseFormData = z.infer<typeof exerciseFormSchema>;
export type RoutineFormData = z.infer<typeof routineFormSchema>;
