import { blogPosts } from '@/data/blog/posts';
import { getSeoPagePath, seoPages } from '@/data/seo-pages';
import { getSeoToolPath, seoTools } from '@/data/tools';
import type { Locale } from '@/i18n/routing';
import { localePrefix } from '@/lib/locale-path';

/**
 * Cross-locale slug recovery for URLs Google indexed before the site moved to
 * `[locale]` routing. Three failure modes show up in Search Console:
 *
 *   /blog/HR-SLUG          → next-intl 308s to /en/blog/HR-SLUG → 404
 *   /en/blog/HR-SLUG       → 404 (right locale prefix, wrong slug)
 *   /hr/blog/EN-SLUG       → 404 (right locale prefix, wrong slug)
 *
 * Same pattern can hit SEO landing pages and tool pages. Without recovery, the
 * accumulated 404s and "Crawled - currently not indexed" entries depress the
 * whole domain's quality score. With recovery, every wrong-locale slug 301s
 * to its canonical localized URL and Google reclaims the link equity.
 *
 * --- Bundle size trade-off ---
 *
 * Importing `blogPosts` pulls the full post content (HR + EN bodies, sections,
 * FAQs) into the middleware bundle because the bundler cannot tree-shake down
 * to just `.slug` once the array is passed to `buildLookup`. Middleware
 * bundle was 246 kB as of May 2026; Vercel's hard limit is 1 MB. The cost is
 * acceptable at current scale and the trade-off is: one source of truth
 * (`posts.ts`) instead of a parallel slug manifest with drift risk.
 *
 * Revisit by extracting a slim `post-slugs.ts` (slug-only) module once the
 * middleware bundle exceeds ~600 kB, or when the blog grows past ~50 posts.
 * The seoPages / seoTools imports are negligible (no inline content) and
 * don't need the same treatment.
 */

const VALID_LOCALES = ['en', 'hr'] as const satisfies readonly Locale[];

type SlugLookup = {
  /** The locale this slug natively belongs to. */
  nativeLocale: Locale;
  /** Returns the canonical URL for this page in the given locale. */
  pathFor: (locale: Locale) => string;
};

function buildLookup<T>(
  items: readonly T[],
  enSlug: (item: T) => string,
  hrSlug: (item: T) => string,
  pathFor: (item: T, locale: Locale) => string,
): Map<string, SlugLookup> {
  const lookup = new Map<string, SlugLookup>();
  for (const item of items) {
    const make = (nativeLocale: Locale): SlugLookup => ({
      nativeLocale,
      pathFor: (locale) => pathFor(item, locale),
    });
    lookup.set(enSlug(item), make('en'));
    lookup.set(hrSlug(item), make('hr'));
  }
  return lookup;
}

const blogLookup = buildLookup(
  blogPosts,
  (post) => post.slug.en,
  (post) => post.slug.hr,
  (post, locale) => `${localePrefix(locale)}/blog/${post.slug[locale]}`,
);

const seoLookup = buildLookup(
  seoPages,
  (page) => page.slugs.en,
  (page) => page.slugs.hr,
  (page, locale) => getSeoPagePath(locale, page),
);

const toolLookup = buildLookup(
  seoTools,
  (tool) => tool.slugs.en,
  (tool) => tool.slugs.hr,
  (tool, locale) => getSeoToolPath(locale, tool),
);

function resolveTarget(
  requestedLocale: string | undefined,
  slug: string,
  lookup: Map<string, SlugLookup>,
): string | null {
  const entry = lookup.get(slug);
  if (!entry) return null;

  // Preserve the user's explicit locale choice when present. Otherwise default
  // to the slug's native locale — that way `/blog/HR-SLUG` lands on the HR
  // version rather than 404ing under /en.
  const requested = requestedLocale as Locale | undefined;
  const targetLocale: Locale =
    requested && VALID_LOCALES.includes(requested) ? requested : entry.nativeLocale;
  return entry.pathFor(targetLocale);
}

/**
 * If `pathname` references a known blog post, SEO landing page, or tool slug
 * but does so under the wrong locale prefix (or no prefix), returns the
 * canonical localized path. Returns null when the URL is already canonical or
 * unrelated. Caller should 301-redirect to the returned path.
 */
export function findCanonicalForWrongLocaleSlug(pathname: string): string | null {
  // Blog posts: /blog/SLUG, /en/blog/SLUG, /hr/blog/SLUG
  const blogMatch = pathname.match(/^\/(?:(en|hr)\/)?blog\/([^/]+)\/?$/);
  if (blogMatch) {
    const target = resolveTarget(blogMatch[1], blogMatch[2], blogLookup);
    return target && target !== pathname ? target : null;
  }

  // Tools: /(en|hr)?/(tools|alati)/SLUG. `/hr/tools/*` and `/hr/alati/*` are
  // already normalized upstream by the tools middleware block; we still match
  // them here to cover `/en/alati/*`, `/tools/HR-SLUG`, etc.
  const toolMatch = pathname.match(/^\/(?:(en|hr)\/)?(?:tools|alati)\/([^/]+)\/?$/);
  if (toolMatch) {
    const target = resolveTarget(toolMatch[1], toolMatch[2], toolLookup);
    return target && target !== pathname ? target : null;
  }

  // SEO landing pages: /SLUG, /en/SLUG, /hr/SLUG (single segment after the
  // optional locale). Only redirects when the slug is a known SEO page slug —
  // unknown single-segment paths (`/faq`, `/blog`, `/en`) fall through.
  const seoMatch = pathname.match(/^\/(?:(en|hr)\/)?([^/]+)\/?$/);
  if (seoMatch) {
    const target = resolveTarget(seoMatch[1], seoMatch[2], seoLookup);
    return target && target !== pathname ? target : null;
  }

  return null;
}
