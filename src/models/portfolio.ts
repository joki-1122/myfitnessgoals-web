/**
 * Trainer portfolio types — mirrors backend DTOs from
 * myfitnessgoals-api `portfolio_dto.go` (Phase 1, PR #200).
 *
 * Pricing is stored in cents (`price_per_session: 5000` = €50.00, `price_per_month: 50000` = €500.00).
 */

/** Response from `GET /api/v1/trainers/me/portfolio` and `PUT /api/v1/trainers/me/portfolio`. */
export interface TrainerProfile {
  id: string;
  trainer_id: string;
  slug: string;
  headline: string;
  bio: string;
  phone: string;
  location_city: string;
  location_country: string; // ISO-2, e.g. "HR"
  years_of_experience: number;
  certifications: string[]; // always array, never null
  languages: string[]; // always array, never null
  website_url: string;
  accepting_clients: boolean;
  price_per_session: number; // cents
  price_per_month: number; // cents
  price_currency: string; // default "EUR"
  session_duration_minutes: number;
  is_published: boolean;
  is_featured: boolean;
  is_verified: boolean;
  completion_score: number; // 0–100
  /** Saved tags. Read these instead of the public profile, which 404s while unpublished. */
  tags: TrainerTagPublic[];
  /** Only on the trainer's own portfolio responses; drives the publish requirements. */
  has_profile_image?: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Body for `PUT /api/v1/trainers/me/portfolio`. All fields optional —
 * omit to leave unchanged. Backend treats `null` as "clear".
 */
export interface UpdateTrainerProfileRequest {
  headline?: string;
  bio?: string;
  phone?: string;
  location_city?: string;
  location_country?: string;
  years_of_experience?: number;
  certifications?: string[];
  languages?: string[];
  website_url?: string;
  accepting_clients?: boolean;
  price_per_month?: number;
  price_per_session?: number;
  price_currency?: string;
  session_duration_minutes?: number;
}

/** Body for `PUT /api/v1/trainers/me/portfolio/publish`. */
export interface PublishPortfolioRequest {
  published: boolean;
}

// ─── Public profile (GET /api/v1/trainers/:id/portfolio) ─────────────────────

export interface PublicTrainerStats {
  total_clients_trained: number;
  // Intentionally omitted from display: total_workouts_supervised, active_routines, total_views
}

export interface TrainerSocialLink {
  id: string;
  platform: string; // instagram | facebook | youtube | tiktok | linkedin | twitter
  url: string;
}

export interface TrainerGalleryAsset {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
  sort_order?: number;
}

export interface TrainerGalleryAssetManage extends TrainerGalleryAsset {
  sort_order: number;
}

export interface TrainerTestimonial {
  id: string;
  client_name: string;
  quote: string;
  photo_url?: string;
}

export interface TrainerTagPublic {
  id: string;
  slug: string;
  name: string;
  category: string;
  icon?: string;
}

/**
 * Response from `GET /api/v1/trainers/:id/portfolio` (public, no auth).
 * Extends TrainerProfile with nested relations + display fields.
 */
export interface PublicTrainerProfile extends TrainerProfile {
  trainer_name: string;
  profile_image_url?: string;
  cover_image_url?: string;
  member_since: string;
  tags: TrainerTagPublic[];
  social_links: TrainerSocialLink[];
  gallery: TrainerGalleryAsset[];
  testimonials: TrainerTestimonial[];
  stats: PublicTrainerStats;
}

/** Client-side hard limits (server enforces these too). */
export const PORTFOLIO_LIMITS = {
  HEADLINE_MAX: 150,
  BIO_MAX: 1000,
  CERTIFICATIONS_MAX: 20,
  LANGUAGES_MAX: 10,
} as const;

export const GALLERY_LIMITS = {
  MAX_ASSETS: 10,
  IMAGE_MAX_BYTES: 5 * 1024 * 1024,
  VIDEO_MAX_BYTES: 100 * 1024 * 1024,
} as const;
