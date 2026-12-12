import createMiddleware from 'next-intl/middleware';
import { NextRequest, NextResponse } from 'next/server';
import { routing } from '@/i18n/routing';
import { LOCALE_COOKIE_MAX_AGE, LOCALE_COOKIE_NAME } from '@/lib/locale-cookie';
import { findCanonicalForWrongLocaleSlug } from '@/lib/slug-recovery';

const LOCALE_COOKIE_OPTIONS = {
  path: '/',
  sameSite: 'lax' as const,
  maxAge: LOCALE_COOKIE_MAX_AGE,
  secure: process.env.NODE_ENV === 'production',
};

// Old `/hr/tools/<EN-slug>` URLs were how the tools page was reached before the
// HR slug split (`/hr/alati/<HR-slug>`). Both the EN→HR slug map and the
// `/hr/`-prefix removal below redirect that legacy shape to the new canonical
// `/alati/<HR-slug>` at the bare path.
const hrToolSlugRedirects: Record<string, string> = {
  'tdee-calculator': 'tdee-kalkulator',
  'protein-calculator': 'kalkulator-proteina',
  'one-rep-max-calculator': 'kalkulator-jednog-maksimalnog-ponavljanja',
};

// Create the next-intl middleware
const intlMiddleware = createMiddleware(routing);

// Auth pages should follow the user's saved language preference. localeDetection
// is disabled globally (see routing.ts) so shared `/en/...` links don't silently
// overwrite a saved HR cookie — but for the auth shell that opt-out is the wrong
// trade-off: a returning user who picked English should land on the English
// login, not the bare HR one. This regex matches the auth paths in both locale
// shapes (bare HR + /en prefix).
const nonDefaultLocales = routing.locales.filter((l) => l !== routing.defaultLocale);
const AUTH_ROUTE_PATTERN = new RegExp(
  `^(?:/(${nonDefaultLocales.join('|')}))?/(login|register|reset-password|confirm-email|join)(/.*)?$`,
);

function pickDesiredLocale(request: NextRequest): string {
  const cookieLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (cookieLocale && routing.locales.includes(cookieLocale as (typeof routing.locales)[number])) {
    return cookieLocale;
  }
  const acceptLang = request.headers.get('accept-language')?.split(',')[0]?.split('-')[0];
  if (acceptLang && routing.locales.includes(acceptLang as (typeof routing.locales)[number])) {
    return acceptLang;
  }
  return routing.defaultLocale;
}

// Routes that should NOT have locale prefix (main app, api, etc.)
const skipLocaleRoutes = [
  '/api',
  '/admin',
  '/home',
  '/exercise',
  '/contract',
  '/affiliate',
  '/routines',
  '/trainer',
  '/trainers',
  '/settings',
  '/portfolio',
  '/client',
  '/workouts',
  '/billing',
  '/chat',
  '/programs',
  '/_next',
  '/images',
  '/favicon',
];

function preserveLocaleCookie(request: NextRequest, response: NextResponse): NextResponse {
  const existingLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (
    existingLocale &&
    routing.locales.includes(existingLocale as (typeof routing.locales)[number]) &&
    response.cookies.get(LOCALE_COOKIE_NAME)?.value !== existingLocale
  ) {
    response.cookies.set(LOCALE_COOKIE_NAME, existingLocale, LOCALE_COOKIE_OPTIONS);
  }
  return response;
}

export default function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Skip middleware for static files and internal Next.js routes.
  if (
    pathname.includes('.') ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/images') ||
    pathname.startsWith('/favicon')
  ) {
    return NextResponse.next();
  }

  // --- Legacy `/hr` prefix migration -----------------------------------------
  // HR is now the default locale and served at the bare URL. Every `/hr/...`
  // URL Google indexed under the previous `localePrefix: 'always'` config
  // permanent-redirects to its bare equivalent so accumulated link equity
  // re-attaches to the canonical URL. Special-cases the legacy tools index
  // (`/hr/tools` and `/hr/alati`) so it collapses into the bare `/alati`
  // index in a single hop instead of chaining through slug recovery.
  if (pathname === '/hr' || pathname.startsWith('/hr/')) {
    const url = request.nextUrl.clone();

    // /hr/tools(/EN-slug?) → /alati(/HR-slug?) — collapses the old shape and
    // the slug split in one 301 instead of bouncing through two redirects.
    if (pathname === '/hr/tools' || pathname.startsWith('/hr/tools/')) {
      const slug = pathname === '/hr/tools' ? '' : pathname.slice('/hr/tools/'.length);
      url.pathname = slug ? `/alati/${hrToolSlugRedirects[slug] ?? slug}` : '/alati';
      return NextResponse.redirect(url, 301);
    }

    // /hr/alati(/...) → /alati(/...) — same content, drop the locale prefix.
    if (pathname === '/hr/alati' || pathname.startsWith('/hr/alati/')) {
      url.pathname = pathname.slice('/hr'.length);
      return NextResponse.redirect(url, 301);
    }

    // Generic case: /hr → /, /hr/contact → /contact, /hr/blog/... → /blog/...
    url.pathname = pathname === '/hr' ? '/' : pathname.slice('/hr'.length);
    return NextResponse.redirect(url, 301);
  }

  // --- Pretty HR slug for the tools index ------------------------------------
  // The file-system route lives at `app/[locale]/tools/[slug]` but Croatian
  // visitors see `/alati/<HR-slug>`. Rewrite (not redirect) directly to the
  // internal locale-prefixed `/hr/tools/...` path: NextResponse.rewrite is
  // terminal middleware behaviour so next-intl's own URL→locale mapping
  // would never run on the rewritten URL. Going straight to `/hr/tools/...`
  // matches the file-system route under the `[locale]` segment and renders
  // with locale=hr without exposing `tools` in the address bar.
  if (pathname === '/alati' || pathname.startsWith('/alati/')) {
    const url = request.nextUrl.clone();
    url.pathname = `/hr${pathname.replace('/alati', '/tools')}`;
    return NextResponse.rewrite(url);
  }

  // --- Cross-locale slug recovery --------------------------------------------
  // Recover URLs Google indexed under the wrong locale prefix (or no prefix
  // at all) from before the site moved to `[locale]` routing. Without this,
  // /en/blog/HR-SLUG → 404, /blog/EN-SLUG → 404 (under bare-path HR), etc.
  // Returns a 301 to the canonical localized URL so we reclaim the link
  // equity Google has already attached to the old URL.
  const recoveredPath = findCanonicalForWrongLocaleSlug(pathname);
  if (recoveredPath && recoveredPath !== pathname) {
    const url = request.nextUrl.clone();
    url.pathname = recoveredPath;
    return NextResponse.redirect(url, 301);
  }

  // --- Auth routes: honor saved language preference --------------------------
  // For /login, /register, /reset-password, /confirm-email (and their /en/
  // variants), pick the locale from cookie → Accept-Language → default and
  // redirect if the URL's locale prefix doesn't match. Cookies are also
  // written so an Accept-Language-derived choice persists across visits.
  const authMatch = pathname.match(AUTH_ROUTE_PATTERN);
  if (authMatch) {
    const urlLocale = authMatch[1] ?? routing.defaultLocale;
    const desiredLocale = pickDesiredLocale(request);

    if (desiredLocale !== urlLocale) {
      const restOfPath = `/${authMatch[2]}${authMatch[3] ?? ''}`;
      const url = request.nextUrl.clone();
      url.pathname =
        desiredLocale === routing.defaultLocale ? restOfPath : `/${desiredLocale}${restOfPath}`;
      const redirect = NextResponse.redirect(url, 307);
      redirect.cookies.set(LOCALE_COOKIE_NAME, desiredLocale, LOCALE_COOKIE_OPTIONS);
      return redirect;
    }
  }

  // --- App-shell routes that skip locale prefix entirely ---------------------
  // These are post-login product routes (/admin, /home, /workouts, ...) that
  // never had a locale segment. Ensure the cookie is seeded so next-intl
  // resolves the correct language on the very first request before any
  // useEffect runs.
  //
  // `/trainers` is special: bare `/trainers` is the app-shell trainers
  // dashboard (no locale prefix), but `/trainers/<slug>` is the public
  // locale-aware profile page under `[locale]/trainers/[slug]`. With HR as
  // the default under `as-needed`, `/trainers/<slug>` is the canonical bare
  // HR URL — it MUST fall through to intlMiddleware so next-intl can rewrite
  // internally to `/hr/trainers/<slug>`. Skip-locale matching here uses
  // exact equality for `/trainers` instead of prefix-startsWith.
  const shouldSkipLocale = skipLocaleRoutes.some((route) => {
    if (route === '/trainers') {
      return pathname === '/trainers';
    }
    // Match on a path-segment boundary, not a raw prefix: otherwise `/trainer`
    // (the dashboard) swallows `/trainers/<slug>` (the public profile), since
    // '/trainers/x'.startsWith('/trainer') is true. The public profile must
    // fall through to next-intl so the bare HR URL rewrites to /hr/trainers/<slug>.
    const matchesRoute = pathname === route || pathname.startsWith(`${route}/`);
    return matchesRoute && !pathname.startsWith('/en') && !pathname.startsWith('/hr');
  });

  if (shouldSkipLocale) {
    const localeCookie = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
    if (!localeCookie) {
      const acceptLang = request.headers.get('accept-language')?.split(',')[0]?.split('-')[0];
      const detectedLocale =
        acceptLang && routing.locales.includes(acceptLang as (typeof routing.locales)[number])
          ? acceptLang
          : routing.defaultLocale;
      const response = NextResponse.next();
      response.cookies.set(LOCALE_COOKIE_NAME, detectedLocale, LOCALE_COOKIE_OPTIONS);
      return response;
    }
    return NextResponse.next();
  }

  // --- All other public pages → next-intl ------------------------------------
  // next-intl handles the `as-needed` prefix logic: bare URLs resolve under
  // HR (the default), `/en/...` resolves under EN. We preserve the user's
  // stored locale cookie across the call so a shared link in a different
  // locale (e.g. /en/... while cookie is hr) doesn't silently flip the
  // saved preference — next-intl would otherwise overwrite NEXT_LOCALE based
  // on the URL prefix.
  const response = intlMiddleware(request);
  return preserveLocaleCookie(request, response);
}

export const config = {
  // Match all pathnames except static files
  matcher: [
    // Match all paths that don't have a file extension
    '/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
};
