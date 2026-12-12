import { routing } from '@/i18n/routing';

/**
 * URL prefix for a given locale under `localePrefix: 'as-needed'`.
 *
 * The default locale (HR) is served at the bare URL — `/`, `/contact`,
 * `/blog/...` — so this returns `''`. Non-default locales return `/<locale>`,
 * giving `/en`, `/en/contact`, etc.
 *
 * Use it to build absolute URLs and locale-aware paths consistently across
 * canonical metadata, sitemap entries, hreflang maps, JSON-LD references,
 * and language-switcher targets. The single source of truth for the routing
 * config's prefix behaviour.
 *
 * Concatenation pattern:
 *   `${siteUrl}${localePrefix(locale)}/contact`
 *     → HR: 'https://x/contact'   EN: 'https://x/en/contact'
 *   `${siteUrl}${localePrefix(locale)}`
 *     → HR: 'https://x'           EN: 'https://x/en'   (canonical home URL,
 *       matches the convention of "no trailing slash on the host root")
 *
 * Accepts plain `string` because page params arrive as `string` and are
 * already validated against `routing.locales` in the locale layout — making
 * callers re-cast everywhere is noise without added safety.
 */
export function localePrefix(locale: string): string {
  return locale === routing.defaultLocale ? '' : `/${locale}`;
}

/**
 * Open Graph locale tag for a routing locale. Maps the short routing code
 * (`hr`, `en`) to the BCP 47 form Open Graph expects (`hr_HR`, `en_US`).
 *
 * Use this on every page-level `metadata.openGraph.locale` so EN content
 * doesn't end up tagged as `hr_HR` (or vice versa) by inheriting a
 * misaligned default from a parent layout.
 */
export function ogLocale(locale: string): 'hr_HR' | 'en_US' {
  return locale === 'hr' ? 'hr_HR' : 'en_US';
}
