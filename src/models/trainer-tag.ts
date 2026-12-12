export type TrainerTagCategory = 'training_type' | 'specialty' | 'population' | 'goal';

/** Shape returned by GET /api/v1/trainer-tags (localized `name` via Accept-Language) */
export interface TrainerTag {
  id: string;
  slug: string;
  name: string;
  category: TrainerTagCategory;
  icon: string;
  sort_order: number;
}

/** Body for POST /api/v1/admin/trainer-tags */
export interface CreateTrainerTag {
  slug: string;
  name_en: string;
  name_hr: string;
  category: TrainerTagCategory;
  icon?: string;
  sort_order: number;
}

/** Body for PUT /api/v1/admin/trainer-tags/:id */
export interface UpdateTrainerTag {
  slug?: string;
  name_en?: string;
  name_hr?: string;
  category?: TrainerTagCategory;
  icon?: string;
  sort_order?: number;
}
