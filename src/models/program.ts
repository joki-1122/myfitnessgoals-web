export type ProgramAssignmentStatus = 'pending_selection' | 'active' | 'completed' | 'cancelled';
export type ScheduledSessionStatus = 'planned' | 'done';
export type CalendarSessionStatus = 'done' | 'planned' | 'missed';
export type ProgramDaySlotType = 'routine' | 'rest';

export interface ProgramDay {
  id: string;
  weekday: number; // 0=Sun, 1=Mon, ..., 6=Sat
  slot_type: ProgramDaySlotType;
  routine_id: string | null;
  notes?: string | null;
}

export interface WeekTemplate {
  id: string;
  week_index: number;
  label?: string | null;
  load_modifier_percent?: number | null;
  is_deload?: boolean;
  days: ProgramDay[];
}

export interface Program {
  id: string;
  title: string;
  description?: string | null;
  user_id?: string | null;
  created_by?: string | null;
  duration_weeks: number;
  week_templates: WeekTemplate[];
  created_at?: string;
  updated_at?: string;
}

export interface ProgramWeekdayOverride {
  from_weekday: number;
  to_weekday: number;
}

export interface TrainingMax {
  routine_id: string;
  exercise_template_id: string;
  load_in_grams: number;
}

export interface ProgramAssignment {
  id: string;
  program_id: string;
  client_id: string;
  trainer_id: string;
  status: ProgramAssignmentStatus;
  start_date: string;
  weekday_overrides: ProgramWeekdayOverride[];
  client_timezone: string | null;
  sessions_generated: number;
  training_maxes: TrainingMax[];
  /** Only set by the client assignment list (GET /clients/:id/program-assignments). */
  program_title?: string;
  /** Only set by the client assignment list (GET /clients/:id/program-assignments). */
  program_duration_weeks?: number;
  updated_at: string;
  deleted_at: string | null;
}

export interface ScheduledSession {
  id: string;
  assignment_id: string;
  client_id: string;
  trainer_id: string;
  routine_id: string;
  scheduled_date: string;
  status: ScheduledSessionStatus;
  notes?: string | null;
  load_modifier_percent?: number | null;
  is_deload?: boolean;
  completed_workout_id: string | null;
  original_date: string | null;
  updated_at: string;
  deleted_at: string | null;
}

// Response from POST /programs/:id/assign
export interface AssignProgramResponse {
  id: string;
  assignment_id: string;
  title: string;
  duration_weeks: number;
  /** The client's copy, with its own routine ids. */
  week_templates?: WeekTemplate[];
}

// Derived type — joins ScheduledSession + computed status + routine name
export interface CalendarSession {
  id: string;
  scheduledDate: string; // normalized YYYY-MM-DD
  status: CalendarSessionStatus;
  routineId: string;
  routineTitle: string;
  notes?: string | null;
  loadModifierPercent: number | null;
  isDeload: boolean;
  assignmentId: string;
  completedWorkoutId: string | null;
}

// Form-level types used in the program builder UI
export interface ProgramDayForm {
  slot_type: ProgramDaySlotType;
  routine_id: string | null;
  notes: string;
}

export interface WeekTemplateForm {
  label: string;
  load_modifier_percent: number | null;
  is_deload: boolean;
  // key = weekday 0–6
  days: Record<number, ProgramDayForm>;
}
