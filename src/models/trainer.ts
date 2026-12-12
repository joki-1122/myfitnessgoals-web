export interface TrainerAsset {
  id: string;
  type: string;
  url: string;
}

/**
 * Portfolio highlights embedded on each trainer in the browse list, present only
 * when the trainer has a published portfolio (otherwise the whole object is absent).
 * `slug` links to the public portfolio page at `/trainers/{slug}`. Pricing is in
 * cents, mirroring `src/models/portfolio.ts`.
 */
export interface TrainerPortfolioPreviewTag {
  id: string;
  slug: string;
  name: string;
  category?: string;
  icon?: string;
}

export interface TrainerPortfolioPreview {
  slug: string;
  headline?: string;
  location_city?: string;
  location_country?: string; // ISO-2, e.g. "HR"
  years_of_experience?: number;
  accepting_clients?: boolean;
  is_verified?: boolean;
  is_featured?: boolean;
  price_per_session?: number; // cents
  price_per_month?: number; // cents
  price_currency?: string; // default "EUR"
  tags?: TrainerPortfolioPreviewTag[]; // specialties (Strength, Weight loss, …)
}

export interface Trainer {
  id: string;
  first_name: string;
  last_name: string;
  sex: string;
  date_of_birth: string;
  updated_at: string;
  created_at: string;
  is_deleted: boolean;
  is_internal: boolean;
  has_free_access: boolean;
  can_view_internal_trainers?: boolean;
  assets: TrainerAsset[];
  // Present only when the trainer has a published portfolio (browse list endpoint).
  portfolio_preview?: TrainerPortfolioPreview;
  // Admin-only fields (present only on admin endpoints)
  email?: string;
  plan?: string;
  subscription_status?: 'active' | 'trialing' | 'past_due' | 'canceled' | 'unpaid';
  current_period_end?: string;
  last_payment_at?: string;
  email_verified?: boolean;
  verification_status?: 'verified' | 'pending';
  /**
   * Portfolio credential badge and curated/featured state. Distinct from
   * `verification_status` (email confirmation): these are admin-curated flags
   * stored on the trainer's portfolio and drive the badges on the public
   * profile. Both default to false (also for trainers without a portfolio).
   */
  is_verified?: boolean;
  is_featured?: boolean;
  /**
   * ISO-8601 UTC timestamp of the trainer's last meaningful activity. Never null
   * on admin endpoints — seeded to `created_at`, so equality with `created_at`
   * means the trainer never returned after registering.
   */
  last_active_at?: string;
}
