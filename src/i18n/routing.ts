import { defineRouting } from 'next-intl/routing';
import { createNavigation } from 'next-intl/navigation';

export const routing = defineRouting({
  locales: ['en', 'hr'],
  // HR is the default: per .steering/02-frontend/seo-strategy.md the primary
  // SEO audience is Croatia + Bosnia & Herzegovina + Serbia + Montenegro
  // (Latin-script Balkan dialect continuum). English is a secondary, paid-
  // acquisition channel rather than an organic-search target.
  defaultLocale: 'hr',
  // `as-needed` makes the default locale (HR) serve at the bare URL — `/`,
  // `/contact`, `/blog`, `/alati`, etc. — while non-default locales keep
  // their prefix (`/en`, `/en/contact`, ...). This is required for Google to
  // pick up the homepage WebSite schema's site name, because site names are
  // not supported on subdirectories — they only apply at the root URL of a
  // host. With `always`, `/` 308-redirected to `/hr` or `/en` and Google fell
  // back to the bare domain (myfitnessgoals.app) for the site name.
  // See: https://developers.google.com/search/docs/appearance/site-names
  localePrefix: 'as-needed',
  // We manage NEXT_LOCALE writes explicitly (language pickers, login). Letting
  // next-intl auto-detect would overwrite a user's chosen preference whenever
  // they follow a URL in a different locale (e.g. shared /en link while their
  // cookie says hr).
  localeDetection: false,
  // Page metadata and the sitemap provide localized alternates. The middleware
  // cannot infer translated dynamic slugs, so its HTTP Link header is disabled.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];

export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
