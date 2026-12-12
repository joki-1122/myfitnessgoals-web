/**
 * Shared activity enums for the admin Activity Tracing view (`src/models/admin-activity.ts`).
 *
 * `action` and `resource_type` are stable machine enums — the backend does NOT
 * localize them; the web app owns the display copy (e.g. created + workout →
 * "logged a workout").
 */

export type ActivityActorType = 'trainer' | 'client';

export type ActivityAction = 'created' | 'updated' | 'deleted';

export type ActivityResourceType = 'workout' | 'routine' | 'exercise';
