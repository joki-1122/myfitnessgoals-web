/**
 * Read-models for the admin Activity Tracing tab (`/admin/activity`).
 *
 * Backed by `GET /api/v1/admin/activity` (epic #290 / BE #289) — a platform-wide,
 * offset-paginated feed of client/trainer CRUD activity. This is a SEPARATE read
 * model from the per-client feed (`GET /api/v1/clients/:clientId/activity`,
 * `src/models/activity.ts`); the per-client endpoint is unchanged.
 *
 * `action` and `resource_type` are stable, untranslated machine enums (shared with
 * the per-client model) — the web app composes the display sentence client-side.
 * `name`/`email` may be empty strings if the account was later hard-deleted (GDPR);
 * always render a fallback.
 */

import type { ActivityAction, ActivityActorType, ActivityResourceType } from './activity';

/** Who initiated the action. `type` lets us badge the initiator's role. */
export interface AdminActivityActor {
  id: string;
  type: ActivityActorType;
  name: string;
  email: string;
  /** Resolved profile image URL; null/absent when none on file (→ initials fallback). */
  photo_url?: string | null;
}

/**
 * The owner of the content the action concerns. Usually the same person as the
 * actor (self-action); a *different* person only when a trainer works on a
 * routine/exercise assigned to a client. So the owner is usually a client, but
 * can be a trainer (their own library) — hence `type`, mirroring the actor.
 */
export interface AdminActivityAffected {
  id: string;
  /** client | trainer. Optional until the backend adds it; mirrors actor.type. */
  type?: ActivityActorType;
  name: string;
  email: string;
  /** Resolved profile image URL; null/absent when none on file (→ initials fallback). */
  photo_url?: string | null;
}

export interface AdminActivityItem {
  id: string;
  action: ActivityAction;
  resource_type: ActivityResourceType;
  /** The affected item. */
  resource_id: string;
  /** Affected resource's title; may be "". */
  summary: string;
  actor: AdminActivityActor;
  affected: AdminActivityAffected;
  created_at: string;
}
