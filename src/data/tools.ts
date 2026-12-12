import { Locale } from '@/i18n/routing';
import { localePrefix } from '@/lib/locale-path';

export const seoTools = [
  {
    id: 'tdee-calculator',
    slugs: {
      en: 'tdee-calculator',
      hr: 'tdee-kalkulator',
    },
    /**
     * 3-5 short feature bullets used in WebApplication schema (featureList).
     * Per-locale so HR/EN search surfaces get translated bullets.
     */
    featureList: {
      en: [
        'Mifflin-St Jeor BMR with four activity multipliers',
        'Suggested target for fat loss, maintenance, or muscle gain',
        'Metric inputs, no account or signup required',
        'Works on web, mobile, and tablet',
      ],
      hr: [
        'Mifflin-St Jeor BMR s četiri faktora aktivnosti',
        'Predloženi cilj za mršavljenje, održavanje ili izgradnju mišića',
        'Metrički unosi, bez registracije ili računa',
        'Radi na webu, mobitelu i tabletu',
      ],
    },
    /**
     * Blog post ids (from src/data/blog/posts.ts) that should be considered
     * topically related to this tool. The page UI does not yet render related
     * blog posts — surfaced here for schema/internal-link follow-up.
     */
    relatedPosts: ['tdee-calorie-guide', 'calories-protein'],
  },
  {
    id: 'protein-calculator',
    slugs: {
      en: 'protein-calculator',
      hr: 'kalkulator-proteina',
    },
    featureList: {
      en: [
        'Daily protein range based on body weight and goal',
        'Practical ranges for cutting, maintenance, and bulking',
        'Metric inputs, no account or signup required',
        'Works on web, mobile, and tablet',
      ],
      hr: [
        'Dnevni raspon proteina prema tjelesnoj težini i cilju',
        'Praktični rasponi za rezanje, održavanje i izgradnju mišića',
        'Metrički unosi, bez registracije ili računa',
        'Radi na webu, mobitelu i tabletu',
      ],
    },
    relatedPosts: ['calories-protein', 'body-recomposition'],
  },
  {
    id: 'one-rep-max-calculator',
    slugs: {
      en: 'one-rep-max-calculator',
      hr: 'kalkulator-jednog-maksimalnog-ponavljanja',
    },
    featureList: {
      en: [
        'Epley formula 1RM from a recent working set',
        'Plan loads as a percentage of estimated max',
        'Metric inputs, no account or signup required',
        'Works on web, mobile, and tablet',
      ],
      hr: [
        'Epley formula za 1RM iz nedavne radne serije',
        'Planiranje opterećenja kao postotak procijenjenog maksimuma',
        'Metrički unosi, bez registracije ili računa',
        'Radi na webu, mobitelu i tabletu',
      ],
    },
    relatedPosts: ['strength-training-after-40'],
  },
] as const;

export type SeoTool = (typeof seoTools)[number];
export type SeoToolId = SeoTool['id'];

export function getSeoToolsIndexPath(locale: Locale) {
  return `${localePrefix(locale)}/${locale === 'hr' ? 'alati' : 'tools'}`;
}

export function getSeoToolBySlug(locale: Locale, slug: string) {
  return seoTools.find((tool) => tool.slugs[locale] === slug);
}

export function getSeoToolPath(locale: Locale, tool: SeoTool) {
  return `${getSeoToolsIndexPath(locale)}/${tool.slugs[locale]}`;
}

export function getSeoToolFeatureList(tool: SeoTool, locale: Locale) {
  return tool.featureList[locale];
}
