export type ActivityType =
  | 'routine_created'
  | 'routine_assigned'
  | 'client_joined'
  | 'client_left'
  | 'contract_received'
  | 'contract_accepted'
  | 'contract_rejected'
  | 'workout_completed'
  | 'exercise_created';

export type AlertType =
  | 'contract_expiring'
  | 'pending_contract'
  | 'inactive_client'
  | 'unassigned_client'
  | 'milestone';

export type AlertPriority = 'high' | 'medium' | 'low';

export type PerformancePeriod = 'week' | 'month';

export type ClientStatus = 'active' | 'needs_attention' | 'inactive';

export type GoalPhase = 'bulking' | 'cutting' | 'maintenance' | 'fat_loss' | 'muscle_gain';

export interface PerformanceMetric {
  value: number;
  label: string;
  description: string;
}

export interface RecentActivity {
  id: string;
  type: ActivityType;
  title: string;
  description: string;
  actor_name: string;
  created_at: string;
}

export interface DashboardClient {
  id: string;
  first_name: string;
  last_name: string;
  profile_image_url: string | null;
  status: ClientStatus;
  workouts_this_week: number;
  workouts_this_month: number;
  workouts_in_period?: number;
  streak_days: number;
  last_workout_at: string | null;
  has_routine: boolean;
  goal_phase: GoalPhase | null;
  adherence_rate?: number | null;
  missed_sessions?: number;
}

export interface WorkoutDay {
  date: string;
  workout_count: number;
}

export interface WorkoutActivity {
  daily_breakdown: WorkoutDay[];
  total_workouts: number;
  avg_per_client_per_week: number;
}

export interface ReadinessAlert {
  client_id: string;
  client_name: string;
  avg_score: number;
  low_factors: string[];
  recorded_at: string;
}

export interface UpcomingAlert {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  due_date: string | null;
  priority: AlertPriority;
}

export interface DashboardResponse {
  trainer: {
    first_name: string;
    last_name: string;
    profile_image_url: string | null;
    member_since: string;
  };
  today: {
    workouts_today: number;
    clients_active_today: number;
    readiness_logs_today: number;
  };
  stats: {
    total_clients: number;
    active_routines: number;
    exercises_created: number;
    pending_contracts: number;
    total_workouts_logged: number;
  };
  stats_comparison: {
    clients_change: number;
    clients_change_percent: number;
    routines_change: number;
    routines_change_percent: number;
    workouts_change: number;
    workouts_change_percent: number;
    avg_workouts_per_client: number;
    avg_workouts_per_client_previous: number;
    new_clients: number;
    churned_clients: number;
    period: string;
  };
  clients: DashboardClient[];
  workout_activity: WorkoutActivity;
  readiness_alerts: ReadinessAlert[];
  performance: {
    period: string;
    client_engagement: PerformanceMetric;
    retention_rate: PerformanceMetric;
    routine_completion: PerformanceMetric;
  };
  recent_activity: RecentActivity[];
  upcoming: {
    total_count: number;
    items: UpcomingAlert[];
  };
}

// Keep old type for backwards compat during migration
export type TopClient = DashboardClient;
