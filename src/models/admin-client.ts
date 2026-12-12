/**
 * Read-models for the admin clients page (`/admin/clients`).
 *
 * Shape mirrors the backend Go DTOs:
 *   - AdminClientDto       → AdminClient
 *   - AdminClientStatsDto  → AdminClientStats
 *   - AdminClientDailySignupDto → DailySignup
 */

export interface AdminClient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  sex: string;
  /** ISO-8601 date, or null when the client has no date of birth on file. */
  date_of_birth: string | null;
  created_at: string;
  /**
   * ISO-8601 UTC timestamp of the user's last meaningful activity. Never null —
   * seeded to `created_at` at signup, so `last_active_at === created_at` means
   * the user never returned after registering.
   */
  last_active_at: string;
  /**
   * URL of the client's profile picture, or null when they have no picture on
   * file. Always present (the backend emits it without omitempty) so the UI can
   * distinguish "no picture" from a missing field.
   */
  profile_image_url: string | null;
  /** UUID of the assigned trainer, or undefined when unassigned. */
  assigned_trainer_id?: string;
  /** Display name of the assigned trainer, or undefined when unassigned. */
  assigned_trainer_name?: string;
  /** Extra active contracts beyond the one displayed. UI renders "+N more". */
  additional_trainers_count: number;
}

export interface DailySignup {
  /** ISO date, e.g. "2026-05-27". */
  date: string;
  count: number;
}

export interface AdminClientStats {
  total_clients: number;
  new_last_7_days: number;
  new_last_30_days: number;
  /** Gap-filled, oldest → newest, length == days requested. */
  daily_signups: DailySignup[];
}
