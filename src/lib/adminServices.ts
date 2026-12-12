import axios, { type AxiosInstance } from 'axios';
import { Trainer } from '@/models/trainer';
import type { AdminExerciseTemplate, AdminCreateExerciseTemplate } from '@/models/exercise';
import type { TrainerTag, CreateTrainerTag, UpdateTrainerTag } from '@/models/trainer-tag';
import type { AdminClient, AdminClientStats } from '@/models/admin-client';
import type { AdminActivityItem } from '@/models/admin-activity';
import type { ActivityAction, ActivityResourceType } from '@/models/activity';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface AdminAction {
  id: string;
  admin_email: string;
  action_type: string;
  target_id: string;
  target_type: string;
  metadata: string; // JSON string — parse for old/new values
  created_at: string;
}

export interface AdminStats {
  total_trainers: number;
  free_access_count: number;
  active_subscriptions_count: number;
  trialing_count: number;
  pro_plan_count: number;
  expiring_soon_count: number;
  new_trainers_this_month: number;
  pending_verification_count: number;
  verified_this_month_count: number;
  failed_deletions_count: number;
  partial_deletions_count: number;
  stale_in_progress_deletions: number;
}

export interface AdminAffiliateInvite {
  id: string;
  trainer_id: string;
  trainer_name: string;
  trainer_email: string;
  referral_code?: string;
  is_active: boolean;
  status: 'pending' | 'active' | 'rejected';
  commission_percentage: number;
  contract_terms: string;
  invited_by_admin_email: string;
  invited_at?: string;
  contract_accepted_at?: string;
  rejected_at?: string;
  updated_at: string;
}

// ─── Deletion monitor types ───────────────────────────────────────────────────

export interface AccountDeletionRecord {
  id: string;
  account_id: string;
  account_type: 'trainer' | 'client';
  email_hash: string;
  status: 'in_progress' | 'completed' | 'partial' | 'failed';
  failed_step?: string;
  error_message?: string;
  requested_at: string;
  completed_at: string | null;
  purge_after: string;
}

// ─── Client ───────────────────────────────────────────────────────────────────

// Use internal Docker URL for server-side, public URL for client-side
const apiUrl = process.env['API_URL_INTERNAL'] ?? process.env['NEXT_PUBLIC_API_URL'] ?? '';

let _clientCache: { token: string; instance: AxiosInstance } | null = null;

function adminClient(token: string): AxiosInstance {
  if (_clientCache?.token === token) return _clientCache.instance;

  const instance = axios.create({
    baseURL: `${apiUrl}/api/v1/admin`,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  instance.interceptors.response.use(
    (response) => response,
    (error) => {
      if (error.response?.status === 401 || error.response?.status === 403) {
        // redirect() from next/navigation only works in Server Components.
        // Use window.location for client-side navigation from axios interceptors.
        if (typeof window !== 'undefined') {
          window.location.href = '/admin';
        }
      }
      return Promise.reject(error);
    },
  );

  _clientCache = { token, instance };
  return instance;
}

// ─── Auth exchange ────────────────────────────────────────────────────────────

export async function exchangeAzureToken(azureToken: string): Promise<string> {
  const { data } = await axios.post<{ token: string }>(`${apiUrl}/api/v1/admin/auth`, {
    azure_token: azureToken,
  });

  return data.token;
}

// ─── Services ─────────────────────────────────────────────────────────────────

// ─── Admin Clients ────────────────────────────────────────────────────────────

/**
 * Server-side sort values for the admin clients/trainers "Last active" column.
 * 'last_active' = most dormant first, 'last_active_desc' = most recently active
 * first. Omit for the default newest-first order.
 */
export type LastActiveSort = 'last_active' | 'last_active_desc';

/**
 * Fetch one page of clients for the admin /clients table.
 *
 * `trainerId` and `unassignedOnly` are mutually exclusive on the backend; the UI
 * should ensure only one is set at a time. Empty `trainerId` is omitted.
 */
export async function getAdminClients(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  search?: string,
  trainerId?: string,
  unassignedOnly?: boolean,
  sort?: LastActiveSort,
): Promise<PaginatedResponse<AdminClient>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (search) params.set('search', search);
  if (trainerId) params.set('trainer_id', trainerId);
  if (unassignedOnly) params.set('unassigned', 'true');
  if (sort) params.set('sort', sort);

  const { data } = await adminClient(token).get<PaginatedResponse<AdminClient>>(
    `/clients?${params.toString()}`,
  );
  return data;
}

/**
 * Fetch the acquisition rollup for the admin /clients stats card.
 * `days` defaults to 30 on the backend.
 */
export async function getAdminClientStats(
  token: string,
  days: number = 30,
): Promise<AdminClientStats> {
  const { data } = await adminClient(token).get<AdminClientStats>(`/clients/stats?days=${days}`);
  return data;
}

// ─── Admin Activity Tracing ─────────────────────────────────────────────────

/**
 * Filters for the admin Activity Tracing feed. All optional. `actorId` (initiator)
 * and `subjectId` (affected party) are independent — set either or both to drill
 * into a specific user. `fromMs`/`toMs` are Unix milliseconds; the backend treats
 * `from` inclusive and `to` exclusive and requires `from < to`.
 */
export interface AdminActivityFilters {
  actorId?: string;
  subjectId?: string;
  action?: ActivityAction;
  resourceType?: ActivityResourceType;
  fromMs?: number;
  toMs?: number;
}

/**
 * Fetch one page of platform-wide activity for the admin /activity tab.
 * Offset-paginated, newest-first. See `GET /api/v1/admin/activity` (BE #289).
 */
export async function getAdminActivity(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  filters: AdminActivityFilters = {},
): Promise<PaginatedResponse<AdminActivityItem>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (filters.actorId) params.set('actor_id', filters.actorId);
  if (filters.subjectId) params.set('subject_id', filters.subjectId);
  if (filters.action) params.set('action', filters.action);
  if (filters.resourceType) params.set('resource_type', filters.resourceType);
  if (filters.fromMs != null) params.set('from', Math.floor(filters.fromMs).toString());
  if (filters.toMs != null) params.set('to', Math.floor(filters.toMs).toString());

  const { data } = await adminClient(token).get<PaginatedResponse<AdminActivityItem>>(
    `/activity?${params.toString()}`,
  );
  return data;
}

// ─── Admin Trainers (existing) ────────────────────────────────────────────────

export async function getAdminTrainers(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  search?: string,
  status?: string,
  subscriptionFilter?: string,
  sort?: LastActiveSort,
): Promise<PaginatedResponse<Trainer>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
    ...(search && { search }),
    ...(status && status !== 'all' && { status }),
    ...(subscriptionFilter &&
      subscriptionFilter !== 'all' && { subscription_filter: subscriptionFilter }),
    ...(sort && { sort }),
  });

  const { data } = await adminClient(token).get<PaginatedResponse<Trainer>>(
    `/trainers?${params.toString()}`,
  );

  return data;
}

export async function patchTrainerFreeAccess(
  token: string,
  trainerId: string,
  hasFreeAccess: boolean,
): Promise<void> {
  await adminClient(token).patch(`/trainers/${trainerId}/free-access`, {
    has_free_access: hasFreeAccess,
  });
}

export async function patchTrainerInternal(
  token: string,
  trainerId: string,
  isInternal: boolean,
): Promise<void> {
  await adminClient(token).patch(`/trainers/${trainerId}/internal`, {
    is_internal: isInternal,
  });
}

export async function patchTrainerVerified(
  token: string,
  trainerId: string,
  isVerified: boolean,
): Promise<void> {
  await adminClient(token).patch(`/trainers/${trainerId}/verification`, {
    is_verified: isVerified,
  });
}

export async function patchTrainerFeatured(
  token: string,
  trainerId: string,
  isFeatured: boolean,
): Promise<void> {
  await adminClient(token).patch(`/trainers/${trainerId}/featured`, {
    is_featured: isFeatured,
  });
}

export async function patchAccountInternalTrainerAccessByEmail(
  token: string,
  email: string,
  canViewInternalTrainers: boolean,
): Promise<void> {
  await adminClient(token).patch('/accounts/internal-trainer-access', {
    email,
    can_view_internal_trainers: canViewInternalTrainers,
  });
}

export async function getAdminStats(token: string): Promise<AdminStats> {
  const { data } = await adminClient(token).get<AdminStats>('/stats');
  return data;
}

export async function getAdminActions(
  token: string,
  page: number = 1,
  pageSize: number = 20,
): Promise<PaginatedResponse<AdminAction>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });

  const { data } = await adminClient(token).get<PaginatedResponse<AdminAction>>(
    `/actions?${params.toString()}`,
  );

  return data;
}

export async function getAdminAffiliateInvites(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  search?: string,
  status?: string,
): Promise<PaginatedResponse<AdminAffiliateInvite>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (search) params.set('search', search);
  if (status && status !== 'all') params.set('status', status);

  const { data } = await adminClient(token).get<PaginatedResponse<AdminAffiliateInvite>>(
    `/affiliates?${params.toString()}`,
  );
  return data;
}

export async function inviteTrainerToAffiliateProgram(
  token: string,
  trainerId: string,
  contractTerms: string,
  commissionPercentage: number,
): Promise<AdminAffiliateInvite> {
  const { data } = await adminClient(token).post<AdminAffiliateInvite>('/affiliates/invite', {
    trainer_id: trainerId,
    contract_terms: contractTerms,
    commission_percentage: commissionPercentage,
  });
  return data;
}

export async function cancelAffiliateInvitation(token: string, id: string): Promise<void> {
  await adminClient(token).delete(`/affiliates/${id}`);
}

// ─── Payment queue types ──────────────────────────────────────────────────────

export interface PaymentQueueItem {
  id: string;
  trainer_id: string;
  trainer_email: string;
  trainer_name: string;
  stripe_payment_id: string;
  stripe_subscription_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'refunded';
  description: string;
  created_at: string;
  updated_at: string;
}

export interface InvoiceListParams {
  page?: number;
  page_size?: number;
  status?: string;
  search?: string;
  from?: number;
  to?: number;
}

// ─── Payment queue service ────────────────────────────────────────────────────

export async function getPaymentQueue(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  search?: string,
  from?: number,
  to?: number,
): Promise<PaginatedResponse<PaymentQueueItem>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (status && status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  if (from !== undefined) params.set('from', from.toString());
  if (to !== undefined) params.set('to', to.toString());
  const { data } = await adminClient(token).get<PaginatedResponse<PaymentQueueItem>>(
    `/payments/queue?${params.toString()}`,
  );
  return data;
}

// ─── Deletion monitor service ─────────────────────────────────────────────────

export async function getDeletionRecords(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  status?: string,
  accountType?: string,
  search?: string,
  from?: number,
  to?: number,
): Promise<PaginatedResponse<AccountDeletionRecord>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (status && status !== 'all') params.set('status', status);
  if (accountType && accountType !== 'all') params.set('account_type', accountType);
  if (search) params.set('search', search);
  if (from !== undefined) params.set('from', from.toString());
  if (to !== undefined) params.set('to', to.toString());

  const { data } = await adminClient(token).get<PaginatedResponse<AccountDeletionRecord>>(
    `/deletions?${params.toString()}`,
  );
  return data;
}

// ─── Webhook types ────────────────────────────────────────────────────────────

export interface WebhookStatsByType {
  type: string;
  category: string;
  count: number;
}

export interface WebhookStats {
  total_processed: number;
  by_type: WebhookStatsByType[];
}

export interface WebhookEvent {
  id: string;
  type: string;
  category: string;
  processed_at: string;
}

// ─── Webhook services ─────────────────────────────────────────────────────────

export async function getWebhookStats(
  token: string,
  from?: number,
  to?: number,
): Promise<WebhookStats> {
  const params = new URLSearchParams();
  if (from !== undefined) params.set('from', from.toString());
  if (to !== undefined) params.set('to', to.toString());
  const query = params.toString();
  const { data } = await adminClient(token).get<WebhookStats>(
    `/webhooks/stats${query ? `?${query}` : ''}`,
  );
  return data;
}

// ─── Invoice services ─────────────────────────────────────────────────────────

export async function getInvoices(
  token: string,
  params: InvoiceListParams = {},
): Promise<PaginatedResponse<PaymentQueueItem>> {
  const { page = 1, page_size = 20, status, search, from, to } = params;
  const p = new URLSearchParams({
    page: page.toString(),
    page_size: page_size.toString(),
  });
  if (status && status !== 'all') p.set('status', status);
  if (search) p.set('search', search);
  if (from !== undefined) p.set('from', from.toString());
  if (to !== undefined) p.set('to', to.toString());
  const { data } = await adminClient(token).get<PaginatedResponse<PaymentQueueItem>>(
    `/invoices?${p.toString()}`,
  );
  return data;
}

export class InvoiceNotFoundError extends Error {
  constructor() {
    super('Invoice not found');
    this.name = 'InvoiceNotFoundError';
  }
}

export async function getInvoiceByID(token: string, id: string): Promise<PaymentQueueItem> {
  try {
    const { data } = await adminClient(token).get<PaymentQueueItem>(`/invoices/${id}`);
    return data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      throw new InvoiceNotFoundError();
    }
    throw err;
  }
}

// ─── Exercise template admin services ────────────────────────────────────────

export async function getAdminExerciseTemplates(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  search?: string,
  muscleGroup?: string,
  equipment?: string,
): Promise<PaginatedResponse<AdminExerciseTemplate>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (search) params.set('search', search);
  if (muscleGroup) params.set('muscle_group', muscleGroup);
  if (equipment) params.set('equipment', equipment);
  const { data } = await adminClient(token).get<PaginatedResponse<AdminExerciseTemplate>>(
    `/exercises/template?${params.toString()}`,
  );
  return data;
}

export async function createAdminExerciseTemplate(
  token: string,
  body: AdminCreateExerciseTemplate,
): Promise<{ id: string }> {
  const { data } = await adminClient(token).post<{ id: string }>('/exercises/template', body);
  return data;
}

export async function updateAdminExerciseTemplate(
  token: string,
  id: string,
  body: AdminCreateExerciseTemplate,
): Promise<void> {
  await adminClient(token).patch(`/exercises/template/${id}`, body);
}

export async function deleteAdminExerciseTemplate(token: string, id: string): Promise<void> {
  await adminClient(token).delete(`/exercises/template/${id}`);
}

export async function uploadAdminExerciseImage(
  token: string,
  id: string,
  file: File,
): Promise<{ image_url: string }> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await adminClient(token).post<{ image_url: string }>(
    `/exercises/template/${id}/image`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  );
  return data;
}

// ─── Trainer tag admin services ─────────────────────────────────────────────

export interface AdminTrainerTag {
  id: string;
  slug: string;
  name_en: string;
  name_hr: string;
  category: TrainerTag['category'];
  icon: string;
  sort_order: number;
}

export async function getAdminTrainerTags(token: string): Promise<AdminTrainerTag[]> {
  // Public endpoint returns localized `name` via Accept-Language.
  // Fetch both locales in parallel to show EN + HR columns in admin.
  const headers = { Authorization: `Bearer ${token}` };
  const url = `${apiUrl}/api/v1/trainer-tags`;

  const [enRes, hrRes] = await Promise.all([
    axios.get<TrainerTag[]>(url, { headers: { ...headers, 'Accept-Language': 'en' } }),
    axios.get<TrainerTag[]>(url, { headers: { ...headers, 'Accept-Language': 'hr' } }),
  ]);

  const hrMap = new Map(hrRes.data.map((t) => [t.id, t.name]));

  return enRes.data.map((t) => ({
    id: t.id,
    slug: t.slug,
    name_en: t.name,
    name_hr: hrMap.get(t.id) ?? t.name,
    category: t.category,
    icon: t.icon,
    sort_order: t.sort_order,
  }));
}

export async function createAdminTrainerTag(
  token: string,
  body: CreateTrainerTag,
): Promise<{ id: string }> {
  const { data } = await adminClient(token).post<{ id: string }>('/trainer-tags', body);
  return data;
}

export async function updateAdminTrainerTag(
  token: string,
  id: string,
  body: UpdateTrainerTag,
): Promise<void> {
  await adminClient(token).put(`/trainer-tags/${id}`, body);
}

export async function deleteAdminTrainerTag(token: string, id: string): Promise<void> {
  await adminClient(token).delete(`/trainer-tags/${id}`);
}

// ─── Jobs / QA types ──────────────────────────────────────────────────────────

export interface SubscriptionRemindersResult {
  scanned: number;
  notified: number;
  failed: number;
}

export interface WeeklyMeasurementRemindersResult {
  scanned_clients: number;
  eligible_clients: number;
  notified_clients: number;
  cutoff: string;
}

export interface PortfolioActivationCampaignResult {
  scanned_trainers: number;
  eligible_trainers: number;
  notified_trainers: number;
}

export interface ContractExpirationResult {
  count: number;
}

export interface SessionRemindersResult {
  scanned_sessions: number;
  notified_sessions: number;
}

export interface ProgramCompletionResult {
  /** Active programs whose last session date has passed and were marked completed. */
  completed: number;
}

/** Result of the retention notification jobs (missed sessions, quiet clients, contract ending). */
export interface RetentionJobResult {
  scanned: number;
  /** Recipients whose push reached at least one device. */
  notified: number;
}

export interface TestSubscriptionReminderResult {
  account_id: string;
  sent: boolean;
  token_registered?: boolean;
}

// ─── Jobs / QA services ───────────────────────────────────────────────────────

export async function runSubscriptionReminders(
  token: string,
): Promise<SubscriptionRemindersResult> {
  const { data } = await adminClient(token).post<SubscriptionRemindersResult>(
    '/jobs/subscription-reminders',
  );
  return data;
}

export async function runWeeklyMeasurementReminders(
  token: string,
): Promise<WeeklyMeasurementRemindersResult> {
  const { data } = await adminClient(token).post<WeeklyMeasurementRemindersResult>(
    '/jobs/weekly-measurement-reminders',
  );
  return data;
}

export async function runPortfolioActivationCampaign(
  token: string,
): Promise<PortfolioActivationCampaignResult> {
  const { data } = await adminClient(token).post<PortfolioActivationCampaignResult>(
    '/jobs/portfolio-activation-campaign',
  );
  return data;
}

export async function runContractExpiration(token: string): Promise<ContractExpirationResult> {
  // The backend may return either `{ count: n }` or a bare JSON number; normalize both.
  const { data } = await adminClient(token).post<ContractExpirationResult | number>(
    '/jobs/contract-expiration',
  );
  if (typeof data === 'number') return { count: data };
  return { count: data?.count ?? 0 };
}

export async function runSessionReminders(token: string): Promise<SessionRemindersResult> {
  const { data } = await adminClient(token).post<SessionRemindersResult>('/jobs/session-reminders');
  return data;
}

export async function runMissedSessionAlerts(token: string): Promise<RetentionJobResult> {
  const { data } = await adminClient(token).post<RetentionJobResult>('/jobs/missed-session-alerts');
  return data;
}

export async function runProgramCompletion(token: string): Promise<ProgramCompletionResult> {
  const { data } = await adminClient(token).post<ProgramCompletionResult>(
    '/jobs/program-completion',
  );
  return { completed: data?.completed ?? 0 };
}

export async function runInactiveClientsSummaries(token: string): Promise<RetentionJobResult> {
  const { data } = await adminClient(token).post<RetentionJobResult>(
    '/jobs/inactive-clients-summaries',
  );
  return data;
}

export async function runContractEndingReminders(token: string): Promise<RetentionJobResult> {
  const { data } = await adminClient(token).post<RetentionJobResult>(
    '/jobs/contract-ending-reminders',
  );
  return data;
}

export async function sendTestSubscriptionReminder(
  token: string,
  body: { account_id?: string; email?: string },
): Promise<TestSubscriptionReminderResult> {
  const { data } = await adminClient(token).post<TestSubscriptionReminderResult>(
    '/jobs/test-subscription-reminder',
    body,
  );
  return data;
}

export async function getWebhookEvents(
  token: string,
  page: number = 1,
  pageSize: number = 20,
  from?: number,
  to?: number,
  category?: string,
): Promise<PaginatedResponse<WebhookEvent>> {
  const params = new URLSearchParams({
    page: page.toString(),
    page_size: pageSize.toString(),
  });
  if (from !== undefined) params.set('from', from.toString());
  if (to !== undefined) params.set('to', to.toString());
  if (category) params.set('category', category);
  const { data } = await adminClient(token).get<PaginatedResponse<WebhookEvent>>(
    `/webhooks?${params.toString()}`,
  );
  return data;
}
