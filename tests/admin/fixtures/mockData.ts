/**
 * Deterministic mock payloads for /api/v1/admin/* endpoints.
 * Shapes mirror the production DTOs in src/models/admin-client.ts and
 * src/models/trainer.ts. Used by the Playwright route-interception layer
 * so the admin UI can render without a backend.
 */

export const mockTrainers = [
  {
    id: 'trainer-1',
    first_name: 'Miro',
    last_name: 'Mrsic',
    sex: 'M',
    date_of_birth: '1985-04-12',
    updated_at: '2026-05-27T12:00:00Z',
    created_at: '2025-01-15T09:30:00Z',
    is_deleted: false,
    is_internal: false,
    has_free_access: false,
    assets: [],
    email: 'miro@example.com',
    plan: 'pro',
    subscription_status: 'active' as const,
    current_period_end: '2026-06-15T00:00:00Z',
    last_payment_at: '2026-05-15T00:00:00Z',
    email_verified: true,
    verification_status: 'verified' as const,
  },
  {
    id: 'trainer-2',
    first_name: 'Ana',
    last_name: 'Horvat',
    sex: 'F',
    date_of_birth: '1990-08-22',
    updated_at: '2026-05-26T10:00:00Z',
    created_at: '2025-03-10T11:00:00Z',
    is_deleted: false,
    is_internal: false,
    has_free_access: true,
    assets: [],
    email: 'ana@example.com',
    plan: 'pro',
    subscription_status: 'trialing' as const,
    email_verified: true,
    verification_status: 'pending' as const,
  },
];

function makeClient(
  i: number,
  opts: { assignedTrainer?: string; extras?: number; profileImageUrl?: string | null } = {},
) {
  const day = String(28 - i).padStart(2, '0');
  return {
    id: `client-${i}`,
    first_name: `Client${i}`,
    last_name: `Lastname${i}`,
    email: `client${i}@example.com`,
    sex: i % 2 === 0 ? 'M' : 'F',
    date_of_birth: '1995-01-01',
    created_at: `2026-02-${day}T10:00:00Z`,
    assigned_trainer_id: opts.assignedTrainer,
    assigned_trainer_name: opts.assignedTrainer === 'trainer-1' ? 'Miro Mrsic' : undefined,
    additional_trainers_count: opts.extras ?? 0,
    // null unless explicitly given, so most rows exercise the initials fallback.
    profile_image_url: opts.profileImageUrl ?? null,
  };
}

export const mockClients = [
  makeClient(0, {
    assignedTrainer: 'trainer-1',
    extras: 0,
    profileImageUrl: 'https://example.com/avatars/client-0.jpg',
  }),
  makeClient(1),
  makeClient(2),
  makeClient(3, { assignedTrainer: 'trainer-1', extras: 7 }),
  makeClient(4),
  makeClient(5, { assignedTrainer: 'trainer-1', extras: 0 }),
  makeClient(6),
  makeClient(7),
  makeClient(8),
  makeClient(9, { assignedTrainer: 'trainer-1', extras: 2 }),
  makeClient(10),
  makeClient(11),
  makeClient(12, { assignedTrainer: 'trainer-1', extras: 0 }),
  makeClient(13),
  makeClient(14),
  makeClient(15, { assignedTrainer: 'trainer-1', extras: 0 }),
  makeClient(16),
  makeClient(17),
  makeClient(18, { assignedTrainer: 'trainer-1', extras: 0 }),
  makeClient(19),
];

export const mockClientStats = {
  total_clients: 20,
  new_last_7_days: 5,
  new_last_30_days: 20,
  daily_signups: Array.from({ length: 30 }, (_, i) => ({
    date: `2026-05-${String(i + 1).padStart(2, '0')}`,
    count: Math.floor(Math.sin(i / 3) * 3 + 4),
  })),
};

export const mockTrainerTags = [
  {
    id: 'tag-1',
    slug: 'strength',
    name: 'Strength',
    category: 'specialty',
    icon: '💪',
    sort_order: 1,
  },
  {
    id: 'tag-2',
    slug: 'mobility',
    name: 'Mobility',
    category: 'specialty',
    icon: '🧘',
    sort_order: 2,
  },
  {
    id: 'tag-3',
    slug: 'powerlifting',
    name: 'Powerlifting',
    category: 'specialty',
    icon: '🏋️',
    sort_order: 3,
  },
];

export const mockTrainerTagsHr = mockTrainerTags.map((t) => ({
  ...t,
  name:
    { strength: 'Snaga', mobility: 'Mobilnost', powerlifting: 'Powerlifting' }[t.slug] ?? t.name,
}));

export const mockWebhookStats = {
  total_processed: 1284,
  by_type: [
    { type: 'invoice.payment_succeeded', category: 'invoice', count: 642 },
    { type: 'customer.subscription.updated', category: 'subscription', count: 318 },
    { type: 'invoice.payment_failed', category: 'invoice', count: 87 },
    { type: 'customer.subscription.deleted', category: 'subscription', count: 41 },
  ],
};

export const mockExerciseTemplates = [
  {
    id: 'tmpl-1',
    name_en: 'Barbell Back Squat',
    name_hr: 'Čučanj s šipkom',
    description_en:
      'A compound lower-body lift performed with a barbell across the upper back. Drives knees and hips through full range while keeping a neutral spine.',
    description_hr: 'Složena vježba donjeg dijela tijela s šipkom preko gornjeg dijela leđa.',
    image_url: null,
    modality: 'weight_and_reps',
    primary_muscle_groups: ['quadriceps', 'glutes'],
    secondary_muscle_groups: ['hamstrings', 'core'],
    equipments: ['barbell', 'rack'],
    created_at: '2025-09-01T10:00:00Z',
    updated_at: '2026-01-12T10:00:00Z',
  },
  {
    id: 'tmpl-2',
    name_en: 'Pull-Up',
    name_hr: 'Zgib',
    description_en:
      'Bodyweight vertical pull initiated from a dead hang. Targets lats and biceps with strong scapular retraction.',
    description_hr: '',
    image_url: null,
    modality: 'bodyweight_reps',
    primary_muscle_groups: ['lats'],
    secondary_muscle_groups: ['biceps', 'traps'],
    equipments: ['bar'],
    created_at: '2025-09-02T10:00:00Z',
    updated_at: '2025-10-02T10:00:00Z',
  },
  {
    id: 'tmpl-3',
    name_en: 'Plank Hold',
    name_hr: 'Plank',
    description_en:
      'Isometric anti-extension hold on forearms and toes. Long-lever stability work for the trunk.',
    description_hr: 'Izometričko držanje na podlakticama i prstima stopala.',
    image_url: null,
    modality: 'duration',
    primary_muscle_groups: ['core'],
    secondary_muscle_groups: ['shoulders'],
    equipments: [],
    created_at: '2025-09-03T10:00:00Z',
    updated_at: '2025-12-01T10:00:00Z',
  },
];

export const mockAdminStats = {
  total_trainers: 2,
  free_access_count: 1,
  active_subscriptions_count: 1,
  trialing_count: 1,
  pro_plan_count: 2,
  expiring_soon_count: 0,
  new_trainers_this_month: 1,
  pending_verification_count: 1,
  verified_this_month_count: 1,
  failed_deletions_count: 0,
  partial_deletions_count: 0,
  stale_in_progress_deletions: 0,
};
