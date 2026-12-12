import { getClient } from './axiosClient';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import type { ChatListItem, ChatListPage, Message } from '@/models/chat';
import { CreateExercise, UpdateExerciseTemplate } from '@/models/exercise';
import {
  Routine,
  CreateRoutine,
  UpdateRoutine,
  Workout,
  CreateWorkout,
  UpdateWorkout,
} from '@/models/routine';
import type {
  ProgramAssignment,
  AssignProgramResponse,
  ScheduledSession,
  Program,
} from '@/models/program';
import { DashboardResponse, PerformancePeriod } from '@/models/dashboard';
import {
  TrendsResponse,
  TrendsGranularity,
  ReadinessEntry,
  BodyMetricEntry,
  GoalPhaseEntry,
} from '@/models/analytics';
import { Trainer } from '@/models/trainer';
import {
  TrainerProfile,
  TrainerSocialLink,
  TrainerGalleryAssetManage,
  UpdateTrainerProfileRequest,
  PublishPortfolioRequest,
} from '@/models/portfolio';
import type { TrainerTag } from '@/models/trainer-tag';
import type { PersonalRecord, WorkoutCreateResponse } from '@/models/personal-record';
import { workoutTimes } from './session-log';

type LoginPayload = {
  email: string;
  password: string;
};

type RegisterClientPayload = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  sex: string;
  weight_in_grams?: number;
  height_in_millimeters?: number;
  date_of_birth: string;
  country?: string;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  health_data_consent: boolean;
};

type RegisterTrainerPayload = {
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  sex: string;
  date_of_birth: string;
  country?: string;
  referral_code?: string;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  health_data_consent: boolean;
};

export type AffiliateSummary = {
  is_enrolled: boolean;
  referral_code?: string;
  is_active: boolean;
  status: 'pending' | 'active' | 'rejected';
  commission_percentage: number;
  contract_terms?: string;
  invited_at?: string;
  contract_accepted_at?: string;
  rejected_at?: string;
  trial_count: number;
  converted_count: number;
  expired_count: number;
};

export type SubscriptionStatus = {
  plan: string;
  subscription_status: string;
  is_active: boolean;
  is_trial: boolean;
  has_free_access: boolean;
  trial_ends_at?: string;
  current_period_end?: string;
  current_client_count: number;
  max_allowed_clients: number;
  requires_upgrade: boolean;
};

export type SubscriptionPlan = {
  name: string;
  amount: number;
  currency: string;
  interval: string;
  client_limit: number;
};

export async function getSubscriptionStatus(locale: string) {
  const client = getClient(locale);
  return client.get<SubscriptionStatus>('/subscriptions/status');
}

export async function getSubscriptionPlans(locale: string) {
  const client = getClient(locale);
  return client.get<SubscriptionPlan[]>('/subscriptions/plans');
}

export async function createSubscriptionCheckout(plan: string, locale: string) {
  const client = getClient(locale);
  return client.post<{ checkout_url: string }>('/subscriptions/create', { plan });
}

// Pass locale as a parameter
export async function login({ email, password }: LoginPayload, locale: string) {
  const client = getClient(locale);
  return client.post('accounts/login', { email, password });
}

// ─── Email confirmation (#355) ───────────────────────────────────────────────

export type EmailStatus = { email: string; email_confirmed: boolean };

/** Current user's email and whether it is confirmed (drives the banner). */
export async function getEmailStatus(locale: string) {
  const client = getClient(locale);
  return client.get<EmailStatus>('/accounts/email-status');
}

/** Sends a new confirmation link to the current user. */
export async function resendEmailConfirmation(locale: string) {
  const client = getClient(locale);
  return client.post('/accounts/resend-confirmation');
}

/** Fixes a typo in the current user's unconfirmed email. */
export async function changeUnconfirmedEmail(email: string, locale: string) {
  const client = getClient(locale);
  return client.patch('/accounts/email', { email });
}

export async function register(payload: RegisterClientPayload, locale: string) {
  const client = getClient(locale);
  return client.post('clients/register', payload);
}

export async function registerTrainer(payload: RegisterTrainerPayload, locale: string) {
  const client = getClient(locale);
  return client.post('trainers/register', payload);
}

export async function getProfile(locale: string) {
  const client = getClient(locale);
  return client.get('/trainers/me');
}

type UpdateProfilePayload = {
  first_name: string;
  last_name: string;
  sex: string;
  date_of_birth: string;
};

type UpdatePrivacyConsentPayload = {
  health_data_consent: boolean;
};

export async function updateProfile(data: UpdateProfilePayload, locale: string) {
  const client = getClient(locale);
  return client.patch('/me', data);
}

export async function getPrivacyConsent(locale: string) {
  const client = getClient(locale);
  return client.get('/me/privacy-consent');
}

export async function updatePrivacyConsent(data: UpdatePrivacyConsentPayload, locale: string) {
  const client = getClient(locale);
  return client.patch('/me/privacy-consent', data);
}

// ─── Trainer portfolio (Phase 1, see myfitnessgoals-api PR #200) ────────────

/** Fetch the current trainer's portfolio. Backend creates the row lazily on first call. */
export async function getTrainerPortfolio(locale: string) {
  const client = getClient(locale);
  return client.get<TrainerProfile>('/trainers/me/portfolio');
}

/**
 * Partial update — every field is optional. Omit to leave unchanged,
 * send `null` to clear. Pricing is in cents.
 */
export async function updateTrainerPortfolio(data: UpdateTrainerProfileRequest, locale: string) {
  const client = getClient(locale);
  return client.put<TrainerProfile>('/trainers/me/portfolio', data);
}

/** Publish or unpublish the portfolio. Returns 204 No Content. */
export async function setPortfolioPublished(published: boolean, locale: string) {
  const client = getClient(locale);
  const body: PublishPortfolioRequest = { published };
  return client.put('/trainers/me/portfolio/publish', body);
}

/** Fetch all available trainer tags (public, localized via Accept-Language). */
export async function getTrainerTags(locale: string) {
  const client = getClient(locale);
  return client.get<TrainerTag[]>('/trainer-tags');
}

/** Replace the trainer's tag selections. Max 10. */
export async function setMyTrainerTags(tagIds: string[], locale: string) {
  const client = getClient(locale);
  return client.put('/trainers/me/tags', { tag_ids: tagIds });
}

export async function getAffiliateSummary(locale: string) {
  const client = getClient(locale);
  return client.get<AffiliateSummary>('/affiliates/me');
}

export async function acceptAffiliateInvitation(locale: string) {
  const client = getClient(locale);
  return client.post<AffiliateSummary>('/affiliates/accept');
}

export async function rejectAffiliateInvitation(locale: string) {
  const client = getClient(locale);
  return client.post<AffiliateSummary>('/affiliates/reject');
}

// ─── Social links (CRUD on /trainers/me/social-links) ────────────────────────

/** The trainer's own social links; works while the portfolio is unpublished. */
export async function getMySocialLinks(locale: string) {
  const client = getClient(locale);
  return client.get<TrainerSocialLink[]>('/trainers/me/social-links');
}

export async function addSocialLink(platform: string, url: string, locale: string) {
  const client = getClient(locale);
  return client.post<TrainerSocialLink>('/trainers/me/social-links', { platform, url });
}

export async function updateSocialLink(id: string, url: string, locale: string) {
  const client = getClient(locale);
  return client.put<TrainerSocialLink>(`/trainers/me/social-links/${id}`, { url });
}

export async function deleteSocialLink(id: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/trainers/me/social-links/${id}`);
}

// ─── Gallery (CRUD on /trainers/me/gallery) ───────────────────────────────────

export async function getTrainerGallery(locale: string) {
  const client = getClient(locale);
  return client.get<TrainerGalleryAssetManage[]>('/trainers/me/gallery');
}

export async function uploadGalleryAsset(
  file: File,
  caption: string | undefined,
  locale: string,
  onProgress?: (percent: number) => void,
) {
  const client = getClient(locale);
  const formData = new FormData();
  formData.append('type', file.type.startsWith('video/') ? 'video' : 'image');
  formData.append('file', file);
  if (caption) formData.append('caption', caption);
  return client.post<TrainerGalleryAssetManage>('/trainers/me/gallery', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded * 100) / e.total));
      }
    },
  });
}

export async function deleteGalleryAsset(assetId: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/trainers/me/gallery/${assetId}`);
}

export async function reorderGalleryAssets(assetIds: string[], locale: string) {
  const client = getClient(locale);
  return client.put('/trainers/me/gallery/reorder', { ordered_ids: assetIds });
}

/** Fetch the public profile (includes nested tags, social_links, gallery). */
export async function getPublicTrainerProfile(trainerId: string, locale: string) {
  const client = getClient(locale);
  return client.get(`/trainers/${trainerId}/portfolio`);
}

export async function changePassword(currentPassword: string, newPassword: string, locale: string) {
  const client = getClient(locale);
  return client.post('/accounts/change-password', {
    old_password: currentPassword,
    new_password: newPassword,
  });
}

export async function deleteAccount(locale: string) {
  const client = getClient(locale);
  return client.delete('/accounts/delete');
}

export async function getExercises(
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
  mine?: boolean,
  muscleGroup?: string,
  equipment?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
    ...(mine !== undefined && { mine: mine.toString() }),
    ...(muscleGroup && { muscle_group: muscleGroup }),
    ...(equipment && { equipment }),
  });
  return client.get(`/exercises/template?${params.toString()}`);
}

export async function getContracts(locale: string) {
  const client = getClient(locale);
  return client.get('/sync/trainingcontracts?updated_at=1970-01-01T00:00:00Z&chunk=1000');
}

export async function getContractsPaginated(
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
  status?: string,
  clientId?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
    ...(status && { status }),
    ...(clientId && { client_id: clientId }),
  });
  return client.get(`/trainingcontract?${params.toString()}`);
}

type CreateContractPayload = {
  /** DD-MM-YYYY; omitted means today. */
  start_date?: string;
  /** DD-MM-YYYY; omitted makes the contract ongoing (no end date). */
  end_date?: string;
  trainer_id: string;
};

export async function createContract(data: CreateContractPayload, locale: string) {
  const client = getClient(locale);
  return client.post('/trainingcontract/new', data);
}

// ─── Trainer invites (#356) ──────────────────────────────────────────────────

export type TrainerInvite = {
  code: string;
  link: string;
  contract_months: number;
  joined_count: number;
};

export type InviteInfo = {
  code: string;
  trainer_id: string;
  first_name: string;
  last_name: string;
  contract_months: number;
  portfolio_slug: string | null;
};

/** The current trainer's invite (created on first use). */
export async function getMyInvite(locale: string) {
  const client = getClient(locale);
  return client.get<TrainerInvite>('/trainers/me/invite');
}

/**
 * Changes how long contracts from the invite last (1-12 months, 0 = ongoing) and/or sets a
 * personal code (#371). A taken code fails with 409 and fields.suggestion.
 */
export async function updateMyInvite(
  update: { contract_months?: number; code?: string },
  locale: string,
) {
  const client = getClient(locale);
  return client.patch<TrainerInvite>('/trainers/me/invite', update);
}

/** Public: who an invite code belongs to. */
export async function lookupInvite(code: string, locale: string) {
  const client = getClient(locale);
  return client.get<InviteInfo>(`/invites/${encodeURIComponent(code)}`);
}

/** Logged-in athlete joins the trainer behind the code. */
export async function joinInvite(code: string, locale: string) {
  const client = getClient(locale);
  return client.post<{ contract_id: string; trainer_id: string }>(
    `/invites/${encodeURIComponent(code)}/join`,
  );
}

export async function lookupClientByEmail(email: string, locale: string) {
  const client = getClient(locale);
  return client.get<{ id: string; first_name: string; last_name: string }>(
    `/clients/lookup?email=${encodeURIComponent(email)}`,
  );
}

export async function createContractByTrainer(
  data: { start_date?: string; end_date?: string; client_id: string },
  locale: string,
) {
  const client = getClient(locale);
  return client.post('/trainingcontract/new', data);
}

export async function acceptContract(contractId: string, locale: string) {
  const client = getClient(locale);
  return client.patch(`/trainingcontract/${contractId}/accept`);
}

export async function rejectContract(contractId: string, locale: string) {
  const client = getClient(locale);
  return client.patch(`/trainingcontract/${contractId}/reject`);
}

export async function cancelContract(contractId: string, locale: string) {
  const client = getClient(locale);
  return client.patch(`/trainingcontract/${contractId}/cancel`);
}

/** Sender takes back a contract request the other party hasn't answered yet. */
export async function withdrawContract(contractId: string, locale: string) {
  const client = getClient(locale);
  return client.patch(`/trainingcontract/${contractId}/withdraw`);
}

/**
 * Trainer sets, moves or removes the end of an active contract. `endDate` is
 * DD-MM-YYYY, or '' to make the contract ongoing (#242).
 */
export async function changeContractEndDate(contractId: string, endDate: string, locale: string) {
  const client = getClient(locale);
  return client.patch(`/trainingcontract/${contractId}/end-date`, { end_date: endDate });
}

/** Ask the other party to continue an active contract from its end date. `endDate` is DD-MM-YYYY. */
export async function renewContract(contractId: string, endDate: string, locale: string) {
  const client = getClient(locale);
  return client.post(`/trainingcontract/${contractId}/renew`, { end_date: endDate });
}

export type NotificationPreferenceType =
  | 'client_workout_completed'
  | 'client_missed_session'
  | 'inactive_clients_summary'
  | 'plan_updated'
  | 'contract_ending';

export type NotificationPreference = { type: NotificationPreferenceType; enabled: boolean };

/** Notification types for the current user's role, in display order. */
export async function getNotificationPreferences(locale: string) {
  const client = getClient(locale);
  return client.get<NotificationPreference[]>('/notification-preferences');
}

/** Changes only the listed types and returns the full, updated list. */
export async function updateNotificationPreferences(
  preferences: NotificationPreference[],
  locale: string,
) {
  const client = getClient(locale);
  return client.patch<NotificationPreference[]>('/notification-preferences', { preferences });
}

export async function createExercise(exercise: CreateExercise, locale: string) {
  const client = getClient(locale);
  return client.post('/exercises/template', exercise);
}

export async function updateExercise(exercise: UpdateExerciseTemplate, locale: string) {
  const client = getClient(locale);
  return client.patch(`/exercises/template/${exercise.id}`, exercise);
}

export async function deleteExercise(exerciseId: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/exercises/template/${exerciseId}`);
}

// Routine services
export async function getRoutines(
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
  assigned?: boolean,
  userId?: string,
  createdBy?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
    ...(assigned !== undefined && { assigned: assigned.toString() }),
    ...(userId && { user_id: userId }),
    ...(createdBy && { created_by: createdBy }),
  });
  return client.get(`/routines?${params.toString()}`);
}

export async function getRoutine(routineId: string, locale: string) {
  const client = getClient(locale);
  return client.get(`/routines/${routineId}`);
}

export async function createRoutine(routine: CreateRoutine, locale: string) {
  const client = getClient(locale);
  return client.post('/routines/create', routine);
}

export async function updateRoutine(routineId: string, routine: UpdateRoutine, locale: string) {
  const client = getClient(locale);
  return client.patch(`/routines/${routineId}`, routine);
}

export async function deleteRoutine(routineId: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/routines/${routineId}`);
}

export async function assignRoutine(routineId: string, clientId: string, locale: string) {
  const client = getClient(locale);
  return client.post(`/routines/${routineId}/assign`, { client_id: clientId });
}

// Workout services
export async function getWorkouts(locale: string) {
  const client = getClient(locale);
  return client.get('/sync/workouts?updated_at=1970-01-01T00:00:00Z&chunk=500');
}

export async function getWorkout(workoutId: string, locale: string) {
  const client = getClient(locale);
  return client.get(`/workouts/${workoutId}`);
}

export async function createWorkout(workout: CreateWorkout, locale: string) {
  const client = getClient(locale);
  return client.post('/workouts', workout);
}

export async function updateWorkout(workoutId: string, workout: UpdateWorkout, locale: string) {
  const client = getClient(locale);
  return client.patch(`/workouts/${workoutId}`, workout);
}

export async function deleteWorkout(workoutId: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/workouts/${workoutId}`);
}

export async function getClientWorkouts(
  clientId: string,
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  dateFrom?: string,
  dateTo?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    user_id: clientId,
    page: page.toString(),
    page_size: pageSize.toString(),
    ordering: '-start_time',
  });
  if (dateFrom) params.set('date_from', dateFrom);
  if (dateTo) params.set('date_to', dateTo);
  return client.get(`/workouts?${params.toString()}`);
}

export async function getLastClientWorkoutForRoutine(
  clientId: string,
  routineId: string,
  locale: string,
) {
  const client = getClient(locale);
  return client.get<Workout>(`/routines/${routineId}/last-workout?client_id=${clientId}`);
}

// Client profile services
export async function getClientProfile(locale: string) {
  const client = getClient(locale);
  return client.get('/clients/me');
}

export async function updateClientMeasurements(
  data: { weight_in_grams?: number; height_in_millimeters?: number },
  locale: string,
) {
  const client = getClient(locale);
  return client.patch('/clients/me/measurements', data);
}

// Workout CSV import
function buildWorkoutImportFormData(
  file: File,
  exerciseMappings: import('@/models/workout-import').ExerciseMapping[],
) {
  const formData = new FormData();
  formData.append('file', file);
  if (exerciseMappings.length > 0) {
    formData.append('exercise_mappings', JSON.stringify(exerciseMappings));
  }
  // CSV times are local wall-clock times; the backend needs the zone to store them correctly.
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timezone) {
    formData.append('timezone', timezone);
  }
  return formData;
}

export async function previewWorkoutsImport(
  file: File,
  locale: string,
  exerciseMappings: import('@/models/workout-import').ExerciseMapping[] = [],
) {
  const client = getClient(locale);
  return client.post<import('@/models/workout-import').WorkoutImportResult>(
    '/workouts/import?dry_run=true',
    buildWorkoutImportFormData(file, exerciseMappings),
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
}

export async function importWorkoutsFromCSV(
  file: File,
  locale: string,
  exerciseMappings: import('@/models/workout-import').ExerciseMapping[] = [],
) {
  const client = getClient(locale);
  return client.post<import('@/models/workout-import').WorkoutImportResult>(
    '/workouts/import',
    buildWorkoutImportFormData(file, exerciseMappings),
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
}

export async function searchExerciseTemplates(
  query: string,
  locale: string,
  page = 1,
  pageSize = 20,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(query.trim() && { search: query.trim() }),
  });
  return client.get<{ items: import('@/models/workout-import').ExerciseTemplate[]; total: number }>(
    `/exercises/template?${params.toString()}`,
  );
}

// Profile asset services
export async function uploadProfileImage(file: File, locale: string) {
  const client = getClient(locale);
  const formData = new FormData();
  formData.append('type', 'profile_image');
  formData.append('file', file);
  return client.post('/accounts/upload-asset', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

export async function uploadCoverImage(file: File, locale: string) {
  const client = getClient(locale);
  const formData = new FormData();
  formData.append('type', 'cover_image');
  formData.append('file', file);
  return client.post('/accounts/upload-asset', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

export async function deleteProfileAsset(assetId: string, locale: string) {
  const client = getClient(locale);
  return client.delete(`/accounts/delete-asset/${assetId}`);
}

// ─── Chat ────────────────────────────────────────────────────────────────────

const CHAT_API_BASE = (process.env['NEXT_PUBLIC_API_URL'] || '') + '/api/v1';

// Web chat list: each conversation comes with the other participant (name + photo),
// a last-message preview and an unread count — all resolved server-side. Replaces the
// mobile `/sync/*` delta-sync path for the web list. Keyset-paginated by activity:
// pass the previous page's `next_cursor` to fetch older conversations (null = end).
// Return type allows the legacy bare-array shape too — the server is mid-rollout from
// `ChatListItem[]` to the paginated envelope; callers normalize via toChatPage.
export function getChats(locale: string, limit = 30, cursor?: string) {
  return getClient(locale).get<ChatListPage | ChatListItem[]>('/chat', {
    params: { limit, ...(cursor ? { cursor } : {}) },
  });
}

export function getOlderMessages(locale: string, chatId: string, createdAtMs: number) {
  return getClient(locale).get<Message[]>('/messages/old', {
    params: { chat_id: chatId, created_at: createdAtMs },
  });
}

export function createChat(locale: string, participantId: string) {
  return getClient(locale).post<{ chat_id: string }>('/chat', { participant_id: participantId });
}

export function sendMessage(
  locale: string,
  chatId: string,
  receiverId: string,
  text: string,
  replyToId?: string,
  attachmentKeys?: string[],
) {
  return getClient(locale).post<{ message_id: string }>('/messages', {
    chat_id: chatId,
    receiver_id: receiverId,
    text,
    ...(replyToId ? { reply_to_message_id: replyToId } : {}),
    ...(attachmentKeys?.length ? { attachment_keys: attachmentKeys } : {}),
  });
}

/** Most all files in one chat message may add up to (#325); the API enforces it too. */
export const MAX_ATTACHMENT_TOTAL_BYTES = 150 * 1024 * 1024;

export interface AttachmentUpload {
  key: string;
  upload_url: string;
  method: string;
  headers: Record<string, string>;
  expires_at: string;
}

/** Upload URLs for a message's files, one per file, in the same order (#325). */
export function requestAttachmentUploads(locale: string, chatId: string, files: File[]) {
  return getClient(locale).post<{ uploads: AttachmentUpload[] }>('/messages/attachment-uploads', {
    chat_id: chatId,
    files: files.map((f) => ({
      file_name: f.name,
      content_type: f.type || 'application/octet-stream',
      size: f.size,
    })),
  });
}

/**
 * Sends one file straight to storage (#325), so large videos skip the API.
 * XHR rather than fetch, because only XHR reports upload progress.
 */
export function uploadToStorage(
  upload: AttachmentUpload,
  file: File,
  onProgress?: (loadedBytes: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(upload.method || 'PUT', upload.upload_url);
    // These headers are part of the URL's signature and must be sent as is
    Object.entries(upload.headers ?? {}).forEach(([name, value]) =>
      xhr.setRequestHeader(name, value),
    );
    xhr.upload.onprogress = (e) => onProgress?.(e.loaded);
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300
        ? resolve()
        : reject(new Error(`Upload failed with status ${xhr.status}`));
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.send(file);
  });
}

/**
 * Uploads a message's files straight to storage and returns their keys (#325).
 * onProgress gets 0–100 for all files together.
 */
export async function uploadAttachments(
  locale: string,
  chatId: string,
  files: File[],
  onProgress?: (percent: number) => void,
): Promise<string[]> {
  const { data } = await requestAttachmentUploads(locale, chatId, files);
  const total = files.reduce((sum, f) => sum + f.size, 0) || 1;
  const loaded = files.map(() => 0);
  let lastPercent = -1;
  await Promise.all(
    data.uploads.map((upload, i) =>
      uploadToStorage(upload, files[i], (bytes) => {
        loaded[i] = bytes;
        const percent = Math.min(
          100,
          Math.floor((loaded.reduce((a, b) => a + b, 0) / total) * 100),
        );
        if (percent !== lastPercent) {
          lastPercent = percent;
          onProgress?.(percent);
        }
      }),
    ),
  );
  return data.uploads.map((u) => u.key);
}

export function markMessageSeen(locale: string, messageId: string) {
  return getClient(locale).put(`/messages/${messageId}/seen`);
}

export function markChatSeen(locale: string, chatId: string) {
  return getClient(locale).put(`/messages/chats/${chatId}/seen`);
}

/** Deletes a message the current user sent (#186). 204, also when already deleted. */
export function deleteChatMessage(locale: string, messageId: string) {
  return getClient(locale).delete(`/messages/${messageId}`);
}

export interface ChatStreamHandlers {
  onMessage: (msg: Message) => void;
  onSeen?: (chatId: string) => void;
  /** A message was deleted by its sender (the message comes with deleted_at set). */
  onDeleted?: (msg: Message) => void;
  /** Fired when the stream opens. `isReconnect` is true for every open after the first. */
  onOpen?: (isReconnect: boolean) => void;
  /** Fired when the stream goes down and a reconnect is scheduled. */
  onDown?: () => void;
}

const SSE_MAX_RETRY_DELAY_MS = 15_000;
// Server sends a `: ping` comment every 3s; if observed pings go silent for this
// long, the connection is half-open/dead and we force a reconnect.
const SSE_HEARTBEAT_TIMEOUT_MS = 12_000;

export function subscribeToMessages(handlers: ChatStreamHandlers): () => void {
  const controller = new AbortController();
  let connController: AbortController | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let watchdog: ReturnType<typeof setInterval> | null = null;
  let everOpened = false;
  let attempt = 0;
  let lastActivityAt = 0;
  // Only arm the watchdog once we've actually seen a heartbeat dispatch — if the
  // server's ping format never surfaces through the parser, the watchdog stays inert
  // instead of reconnect-looping on a healthy connection.
  let heartbeatSeen = false;

  const stopWatchdog = () => {
    if (watchdog) {
      clearInterval(watchdog);
      watchdog = null;
    }
  };

  const scheduleReconnect = () => {
    if (controller.signal.aborted) return;
    stopWatchdog();
    handlers.onDown?.();
    const delay = Math.min(1000 * 2 ** attempt, SSE_MAX_RETRY_DELAY_MS);
    attempt++;
    retryTimer = setTimeout(connect, delay);
  };

  const connect = () => {
    if (controller.signal.aborted) return;
    // Read the token fresh on every attempt — it may have been refreshed by an axios
    // call (e.g. the pre-reconnect resync) since the previous connection was made.
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    connController = new AbortController();

    fetchEventSource(`${CHAT_API_BASE}/chat/sse`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      signal: connController.signal,
      // Keep the stream alive in hidden tabs so messages aren't missed; the library
      // default would tear it down on visibilitychange.
      openWhenHidden: true,
      async onopen(response) {
        const contentType = response.headers.get('content-type') ?? '';
        if (!response.ok || !contentType.startsWith('text/event-stream')) {
          // 401 (expired token) or transient server error — throw so our own retry
          // loop runs; the resync triggered by onDown/onOpen refreshes the token.
          throw new Error(`SSE open failed: ${response.status}`);
        }
        const isReconnect = everOpened;
        everOpened = true;
        attempt = 0;
        lastActivityAt = Date.now();
        stopWatchdog();
        watchdog = setInterval(() => {
          if (heartbeatSeen && Date.now() - lastActivityAt > SSE_HEARTBEAT_TIMEOUT_MS) {
            connController?.abort();
            scheduleReconnect();
          }
        }, 3000);
        handlers.onOpen?.(isReconnect);
      },
      onmessage(event) {
        lastActivityAt = Date.now();
        if (!event.data) {
          // Empty dispatch produced by the server's `: ping` keepalive comments
          heartbeatSeen = true;
          return;
        }
        try {
          const parsed = JSON.parse(event.data);
          if (event.event === 'seen') {
            handlers.onSeen?.(parsed.chat_id);
          } else if (event.event === 'deleted') {
            handlers.onDeleted?.(parsed as Message);
          } else {
            handlers.onMessage(parsed as Message);
          }
        } catch {
          // malformed event
        }
      },
      onclose() {
        // Server closed the stream (e.g. its 5s write deadline) — reconnect
        throw new Error('SSE closed by server');
      },
      onerror(err) {
        // Throw to stop fetchEventSource's internal retry (it would reuse stale
        // headers forever); our catch below schedules the reconnect instead.
        throw err instanceof Error ? err : new Error('SSE error');
      },
    }).catch(() => {
      if (!controller.signal.aborted) scheduleReconnect();
    });
  };

  connect();

  return () => {
    controller.abort();
    connController?.abort();
    if (retryTimer) clearTimeout(retryTimer);
    stopWatchdog();
  };
}

// Trainers
export async function getTrainers(
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
  });
  return client.get(`/trainers?${params.toString()}`);
}

// Dashboard
export async function getDashboard(locale: string, performancePeriod?: PerformancePeriod) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (performancePeriod) params.set('performance_period', performancePeriod);
  const query = params.toString();
  return client.get<DashboardResponse>(`/dashboard${query ? `?${query}` : ''}`);
}

// Analytics — Trends
export async function getMyTrends(
  locale: string,
  from: string,
  to: string,
  granularity: TrendsGranularity = 'week',
  timezone?: string,
  exerciseIds?: string[],
) {
  const client = getClient(locale);
  const params = new URLSearchParams({ from, to, granularity });
  if (timezone) params.set('timezone', timezone);
  if (exerciseIds?.length) params.set('exercise_ids', exerciseIds.join(','));
  return client.get<TrendsResponse>(`/analytics/me/trends?${params.toString()}`);
}

export async function getClientTrends(
  clientId: string,
  locale: string,
  from: string,
  to: string,
  granularity: TrendsGranularity = 'week',
  timezone?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({ from, to, granularity });
  if (timezone) params.set('timezone', timezone);
  return client.get<TrendsResponse>(`/analytics/clients/${clientId}/trends?${params.toString()}`);
}

// Analytics — Readiness
export async function getMyReadiness(locale: string, from?: string, to?: string, limit?: number) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  return client.get<ReadinessEntry[]>(`/analytics/me/readiness${query ? `?${query}` : ''}`);
}

export async function getClientReadiness(
  clientId: string,
  locale: string,
  from?: string,
  to?: string,
  limit?: number,
) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  if (limit) params.set('limit', String(limit));
  const query = params.toString();
  return client.get<ReadinessEntry[]>(
    `/analytics/clients/${clientId}/readiness${query ? `?${query}` : ''}`,
  );
}

export async function getClientBodyMetrics(
  clientId: string,
  locale: string,
  from?: string,
  to?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return client.get<BodyMetricEntry[]>(
    `/analytics/clients/${clientId}/body-metrics${query ? `?${query}` : ''}`,
  );
}

export async function getMyBodyMetrics(locale: string, from?: string, to?: string) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const query = params.toString();
  return client.get<BodyMetricEntry[]>(`/analytics/me/body-metrics${query ? `?${query}` : ''}`);
}

export async function getClientGoalPhases(clientId: string, locale: string, activeOn?: string) {
  const client = getClient(locale);
  const params = new URLSearchParams();
  if (activeOn) params.set('active_on', activeOn);
  const query = params.toString();
  return client.get<GoalPhaseEntry[]>(
    `/analytics/clients/${clientId}/goal-phases${query ? `?${query}` : ''}`,
  );
}

const SYNC_CHUNK = 500;
const SYNC_MAX_PAGES = 50;

export async function getProgramAssignments(locale: string): Promise<ProgramAssignment[]> {
  const client = getClient(locale);
  const results: ProgramAssignment[] = [];
  let updatedAt = '1970-01-01T00:00:00Z';
  let lastId = '';
  let page = 0;

  while (page < SYNC_MAX_PAGES) {
    const params = new URLSearchParams({ updated_at: updatedAt, chunk: String(SYNC_CHUNK) });
    if (lastId) params.set('last_id', lastId);
    const res = await client.get<ProgramAssignment[]>(`/sync/program-assignments?${params}`);
    const items: ProgramAssignment[] = res.data ?? [];
    const active = items.filter((a) => !a.deleted_at);
    results.push(...active);
    if (items.length < SYNC_CHUNK) break;
    const last = items[items.length - 1];
    updatedAt = last.updated_at;
    lastId = last.id;
    page++;
  }

  return results;
}

export async function getScheduledSessions(locale: string): Promise<ScheduledSession[]> {
  const client = getClient(locale);
  const results: ScheduledSession[] = [];
  let updatedAt = '1970-01-01T00:00:00Z';
  let lastId = '';
  let page = 0;

  while (page < SYNC_MAX_PAGES) {
    const params = new URLSearchParams({ updated_at: updatedAt, chunk: String(SYNC_CHUNK) });
    if (lastId) params.set('last_id', lastId);
    const res = await client.get<ScheduledSession[]>(`/sync/scheduled-sessions?${params}`);
    const items: ScheduledSession[] = res.data ?? [];
    const active = items.filter((s) => !s.deleted_at);
    results.push(...active);
    if (items.length < SYNC_CHUNK) break;
    const last = items[items.length - 1];
    updatedAt = last.updated_at;
    lastId = last.id;
    page++;
  }

  return results;
}

export async function getPrograms(
  locale: string,
  page: number = 1,
  pageSize: number = 10,
  search?: string,
) {
  const client = getClient(locale);
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
  });
  return client.get<{ items: Program[]; total_pages: number; total_items: number }>(
    `/programs?${params.toString()}`,
  );
}

export async function getClientProgramAssignments(
  clientId: string,
  locale: string,
  page = 1,
  pageSize = 10,
): Promise<{ items: ProgramAssignment[]; total_pages: number; total_items: number }> {
  const client = getClient(locale);
  const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) });
  const res = await client.get<{
    items: ProgramAssignment[];
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  }>(`/clients/${clientId}/program-assignments?${params}`);
  return res.data;
}

/** One assignment's sessions, oldest first (trainer or the owning client). */
export async function getAssignmentSessions(
  assignmentId: string,
  locale: string,
): Promise<ScheduledSession[]> {
  const client = getClient(locale);
  const res = await client.get<ScheduledSession[]>(`/program-assignments/${assignmentId}/sessions`);
  return res.data ?? [];
}

export async function cancelProgramAssignment(
  assignmentId: string,
  locale: string,
): Promise<ProgramAssignment> {
  const client = getClient(locale);
  const res = await client.patch<ProgramAssignment>(`/program-assignments/${assignmentId}/cancel`);
  return res.data;
}

export async function getProgram(programId: string, locale: string): Promise<Program> {
  const client = getClient(locale);
  const res = await client.get<Program>(`/programs/${programId}`);
  return res.data;
}

export async function deleteProgram(programId: string, locale: string): Promise<void> {
  const client = getClient(locale);
  await client.delete(`/programs/${programId}`);
}

export interface ProgramPayload {
  title: string;
  description?: string;
  duration_weeks: number;
  week_templates: Array<{
    label?: string;
    load_modifier_percent?: number;
    is_deload?: boolean;
    days: Array<{
      weekday: number;
      slot_type: 'routine' | 'rest';
      routine_id?: string;
      notes?: string;
    }>;
  }>;
}

export async function createProgram(data: ProgramPayload, locale: string): Promise<Program> {
  const client = getClient(locale);
  const res = await client.post<Program>('/programs/create', data);
  return res.data;
}

export async function updateProgram(
  programId: string,
  data: ProgramPayload,
  locale: string,
): Promise<Program> {
  const client = getClient(locale);
  const res = await client.patch<Program>(`/programs/${programId}`, data);
  return res.data;
}

export async function duplicateProgram(
  programId: string,
  title: string | undefined,
  locale: string,
): Promise<Program> {
  const client = getClient(locale);
  const res = await client.post<Program>(
    `/programs/${programId}/duplicate`,
    title ? { title } : {},
  );
  return res.data;
}

export async function assignProgram(
  programId: string,
  clientId: string,
  locale: string,
): Promise<AssignProgramResponse> {
  const client = getClient(locale);
  const res = await client.post<AssignProgramResponse>(`/programs/${programId}/assign`, {
    client_id: clientId,
  });
  return res.data;
}

export async function scheduleAssignment(
  assignmentId: string,
  data: { start_date: string; client_timezone: string },
  locale: string,
): Promise<void> {
  const client = getClient(locale);
  await client.post(`/program-assignments/${assignmentId}/schedule`, data);
}

export async function updateTrainingMaxes(
  assignmentId: string,
  maxes: { routine_id: string; exercise_template_id: string; load_in_grams: number }[],
  locale: string,
): Promise<void> {
  const client = getClient(locale);
  await client.patch(`/program-assignments/${assignmentId}/training-maxes`, {
    training_maxes: maxes,
  });
}

/** Moves one training weekday for the rest of the block (0 = Sunday … 6 = Saturday). */
export async function moveTrainingDay(
  assignmentId: string,
  fromWeekday: number,
  toWeekday: number,
  locale: string,
): Promise<ProgramAssignment> {
  const client = getClient(locale);
  const res = await client.patch<ProgramAssignment>(
    `/program-assignments/${assignmentId}/move-day`,
    {
      from_weekday: fromWeekday,
      to_weekday: toWeekday,
    },
  );
  return res.data;
}

export async function rescheduleSession(
  sessionId: string,
  newDate: string,
  locale: string,
): Promise<ScheduledSession> {
  const client = getClient(locale);
  const res = await client.patch<ScheduledSession>(`/scheduled-sessions/${sessionId}/reschedule`, {
    new_date: newDate,
  });
  return res.data;
}

export async function completeSession(
  sessionId: string,
  routineId: string,
  exercises: CreateWorkout['exercises'],
  title: string,
  /** Required by the API (it rejects an empty description). */
  description: string,
  /** How long it took; null leaves start = end, so duration stats skip it. */
  durationMinutes: number | null,
  locale: string,
): Promise<WorkoutCreateResponse> {
  const client = getClient(locale);
  const { start, end } = workoutTimes(new Date(), durationMinutes);
  const res = await client.post<WorkoutCreateResponse>('/workouts/create', {
    title,
    description,
    start_time: start,
    end_time: end,
    exercises,
    routine_id: routineId,
    scheduled_session_id: sessionId,
  });
  return res.data;
}

export async function getPersonalRecords(locale: string): Promise<PersonalRecord[]> {
  const client = getClient(locale);
  const res = await client.get<PersonalRecord[]>('/personal-records');
  return res.data ?? [];
}

export async function getSyncRoutines(locale: string): Promise<Routine[]> {
  const client = getClient(locale);
  const results: Routine[] = [];
  let updatedAt = '1970-01-01T00:00:00Z';
  let lastId = '';
  let page = 0;

  while (page < SYNC_MAX_PAGES) {
    const params = new URLSearchParams({ updated_at: updatedAt, chunk: String(SYNC_CHUNK) });
    if (lastId) params.set('last_id', lastId);
    const res = await client.get<Routine[]>(`/sync/routines?${params}`);
    const items: Routine[] = res.data ?? [];
    results.push(...items.filter((r) => !r.deleted_at));
    if (items.length < SYNC_CHUNK) break;
    const last = items[items.length - 1];
    updatedAt = last.updated_at;
    lastId = last.id;
    page++;
  }

  return results;
}
