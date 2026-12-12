import { Locale, routing } from '@/i18n/routing';

/**
 * Regional locale codes mapped to the Croatian page. The Croatian/Bosnian/
 * Serbian (Latin)/Montenegrin dialect continuum is mutually intelligible, so a
 * single Croatian URL serves the entire Balkan market. Declaring these
 * variants explicitly tells Google to surface the HR page for searchers in
 * each region instead of guessing.
 *
 * Why these specific codes (and not others):
 *
 * - `hr` (base, added by the routing.locales loop, not listed here) already
 *   covers all Croatian speakers globally — Croatia included. Adding `hr-HR`
 *   on top of `hr` pointing to the same URL is the duplicate-hreflang
 *   mistake Google explicitly warns against, so we leave it out.
 * - `bs` claims the Bosnian variant for the Bosnia & Herzegovina market.
 * - `sr-RS` / `sr-ME` claim Serbian in Serbia and Montenegro.
 *
 * Google hreflang only understands ISO 639-1 language + optional ISO 3166-1
 * alpha-2 region — it does NOT support script subtags (`Latn`/`Cyrl`) and
 * silently ignores any tag that carries one. Earlier we emitted `sr-Latn*`
 * to signal "Serbian in Latin script"; Google discarded those entirely and
 * on-page audits flagged them as invalid, so we use region-only Serbian codes.
 * Our content is Latin-script, and there is no valid hreflang way to declare
 * script — Serbian searchers simply see the Latin page we serve, which is fine.
 *
 * We also keep this list minimal: every extra code here points at the SAME bare
 * HR URL, and over-claiming duplicate URLs weakens the whole hreflang cluster.
 */
const BALKAN_REGIONAL_VARIANTS_FOR_HR = ['bs', 'sr-RS', 'sr-ME'] as const;

/**
 * Builds the hreflang `languages` map for a localized resource (page, blog
 * post, tool, etc.). The `getPath` callback receives a routing locale and
 * returns the absolute URL for that locale's version of the resource.
 *
 * Each routing locale gets its own entry. The Croatian URL is additionally
 * exposed under every Balkan regional variant so Google treats the HR content
 * as the appropriate answer for bs / sr-RS / sr-ME searchers. `x-default`
 * falls back to English.
 */
export function buildHreflangLanguages(getUrl: (locale: Locale) => string): Record<string, string> {
  const languages: Record<string, string> = {};

  for (const locale of routing.locales) {
    languages[locale] = getUrl(locale);
  }

  const hrUrl = getUrl('hr');
  for (const regional of BALKAN_REGIONAL_VARIANTS_FOR_HR) {
    languages[regional] = hrUrl;
  }

  languages['x-default'] = getUrl('en');

  return languages;
}
