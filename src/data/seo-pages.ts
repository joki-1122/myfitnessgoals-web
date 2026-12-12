import { Locale } from '@/i18n/routing';
import { localePrefix } from '@/lib/locale-path';

export const seoPages = [
  {
    id: 'workout-tracker',
    slugs: {
      en: 'workout-tracker-app',
      hr: 'aplikacija-za-pracenje-treninga',
    },
  },
  {
    id: 'workout-planner',
    slugs: {
      en: 'workout-planner-app',
      hr: 'planer-treninga-aplikacija',
    },
  },
  {
    id: 'personal-trainer-software',
    slugs: {
      en: 'personal-trainer-software',
      hr: 'softver-za-osobne-trenere',
    },
  },
  {
    id: 'client-progress-tracking',
    slugs: {
      en: 'client-progress-tracking',
      hr: 'pracenje-napretka-klijenata',
    },
  },
  {
    id: 'online-coaching-platform',
    slugs: {
      en: 'online-coaching-platform',
      hr: 'platforma-za-online-treninge',
    },
  },
  {
    id: 'find-personal-trainer',
    slugs: {
      en: 'find-a-personal-trainer',
      hr: 'pronadi-osobnog-trenera',
    },
  },
  {
    id: 'gym-workout-app',
    slugs: {
      en: 'gym-workout-app',
      hr: 'aplikacija-za-teretane',
    },
  },
  {
    id: 'workout-journal-app',
    slugs: {
      en: 'workout-journal-app',
      hr: 'dnevnik-treninga',
    },
  },
  // Trainer→client invoicing landing page. GATED OUT until the feature ships.
  //
  // The HR slug targets the "fiskalna aplikacija za trenere" query (26
  // monthly impressions, position 20 in GSC as of May 2026) which Croatian
  // personal trainers running as obrt or paušalist must address from 1 Jan
  // 2026 under Fiskalizacija 2.0.
  //
  // SCOPE: Page is strictly about the trainer's *own business* invoicing of
  // their *end clients* for real coaching services rendered — outside Apple
  // IAP scope. The page must never mention MFG's own subscription pricing or
  // plan tiers (see .steering/03-architecture/payments.md).
  //
  // TO RE-ENABLE: When the trainer→client invoicing feature is in
  // production, uncomment the entry below, restore `'client-invoicing'` in
  // SERVICE_PAGE_IDS (src/app/[locale]/[marketingSlug]/page.tsx) and in the
  // `fiskalizacija-trainer-guide-2026` entry of BLOG_TO_SEO_PAGES below,
  // and update the Fiskalizacija blog post's ctaSecondary text + link.
  // Translations in messages/{en,hr}.json under Marketing.pages.client-invoicing
  // remain in place and are ready to go.
  // {
  //   id: 'client-invoicing',
  //   slugs: {
  //     en: 'client-invoicing-software',
  //     hr: 'fiskalna-aplikacija-za-trenere',
  //   },
  // },
] as const;

export type SeoPage = (typeof seoPages)[number];
export type SeoPageId = SeoPage['id'];

export function getSeoPageBySlug(locale: Locale, slug: string) {
  return seoPages.find((page) => page.slugs[locale] === slug);
}

export function getSeoPagePath(locale: Locale, page: SeoPage) {
  return `${localePrefix(locale)}/${page.slugs[locale]}`;
}

// Maps each blog post id to the SEO landing pages most relevant for its readers.
// Used for contextual internal links in the blog sidebar.
const BLOG_TO_SEO_PAGES: Record<string, SeoPageId[]> = {
  'japanese-walking': ['workout-tracker', 'workout-journal-app'],
  'zone-2-cardio': ['workout-tracker', 'workout-planner'],
  'body-recomposition': ['workout-tracker', 'workout-journal-app', 'client-progress-tracking'],
  'calories-protein': ['workout-tracker', 'gym-workout-app'],
  'creatine-guide': ['workout-tracker', 'gym-workout-app'],
  'home-workout': ['workout-tracker', 'workout-planner'],
  'tdee-calorie-guide': ['workout-tracker', 'workout-journal-app'],
  'glp1-muscle-loss': ['workout-tracker', 'client-progress-tracking'],
  'walking-pad-weight-loss': ['workout-tracker', 'workout-journal-app'],
  'creatine-for-women': ['workout-tracker', 'gym-workout-app'],
  'hyrox-beginner-guide': ['workout-tracker', 'workout-planner', 'gym-workout-app'],
  'strength-training-after-40': ['workout-tracker', 'workout-planner', 'gym-workout-app'],
  'fiskalizacija-trainer-guide-2026': ['personal-trainer-software', 'find-personal-trainer'],
  // When client-invoicing landing is re-enabled (see comment above on the
  // seoPages array), put 'client-invoicing' first in the array above so the
  // sidebar surfaces it as the primary related page for this article.
};

export function getRelatedSeoPagesForBlogPost(blogPostId: string): SeoPage[] {
  const ids = BLOG_TO_SEO_PAGES[blogPostId] ?? ['workout-tracker', 'personal-trainer-software'];
  return ids
    .map((id) => seoPages.find((page) => page.id === id))
    .filter((page): page is SeoPage => page !== undefined);
}
