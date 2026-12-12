import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { cookies, headers } from 'next/headers';
import { getLocale, getTranslations } from 'next-intl/server';
import { AppDocumentBody } from './app-shell';
import { NotFoundContent, notFoundCtaClasses } from '@/components/not-found-content';
import { routing, type Locale } from '@/i18n/routing';
import { LOCALE_COOKIE_NAME } from '@/lib/locale-cookie';
import { siteDetails } from '@/data/landing/siteDetails';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: false },
};

const isSupportedLocale = (value: string | undefined | null): value is Locale =>
  !!value && routing.locales.includes(value as Locale);

/**
 * Pick the locale for the root 404.
 *
 * `getLocale()` returns the **route** locale: `en` for an explicit `/en/...`
 * URL, but the forced default (`hr`) for every bare URL — next-intl pins bare
 * paths to the default locale so Google attaches the homepage's WebSite schema
 * to the root domain. That SEO rule does not apply to a `noindex` 404, so for
 * bare URLs we follow the visitor's own language instead.
 *
 * The catch: next-intl also seeds `NEXT_LOCALE=<defaultLocale>` into the request
 * for bare paths, and Next.js merges that into `cookies()` — so a cookie equal
 * to the default is ambiguous (it might be that auto-seed, not a real choice).
 * A **non-default** cookie can only come from an explicit user action (language
 * switcher / login), so it wins outright. Otherwise we honour the browser's
 * `Accept-Language`, then fall back to the default.
 *
 * Trade-off: a visitor who explicitly chose the *default* locale but browses in
 * the other language sees the 404 in their browser language, because that case
 * is indistinguishable from the auto-seed at render time. We accept it — getting
 * fresh visitors into their own language matters more on a `noindex` 404, and
 * fixing it would mean threading the raw request cookie through middleware.
 */
async function resolveNotFoundLocale(routeLocale: string): Promise<string> {
  // Explicit `/en/...` URL — the prefix is the strongest signal, trust it.
  if (routeLocale !== routing.defaultLocale && isSupportedLocale(routeLocale)) {
    return routeLocale;
  }

  // A deliberate non-default language choice beats the browser guess.
  const cookieLocale = (await cookies()).get(LOCALE_COOKIE_NAME)?.value;
  if (isSupportedLocale(cookieLocale) && cookieLocale !== routing.defaultLocale) {
    return cookieLocale;
  }

  // Otherwise follow the browser language, then the default.
  const browserLocale = (await headers()).get('accept-language')?.split(',')[0]?.split('-')[0];
  if (isSupportedLocale(browserLocale)) {
    return browserLocale;
  }

  return routing.defaultLocale;
}

/**
 * Root 404 page. Next.js renders this for **any unmatched URL** across the
 * whole application — paths that bypass the [locale] prefix (`/home/typo`,
 * `/admin/random`) plus paths the `[locale]` segment can't resolve (since
 * `[marketingSlug]` uses `dynamicParams: false`, those auto-404 here rather
 * than going through `[locale]/not-found.tsx`).
 *
 * Per-segment `not-found.tsx` files still exist for explicit `notFound()`
 * calls inside their segments — e.g. `[locale]/blog/[slug]` and
 * `[locale]/tools/[slug]` call `notFound()` when the slug doesn't resolve,
 * and those keep their localised header/footer chrome.
 *
 * **Why we render `<html>` and `<body>` here:** the root `layout.tsx` is a
 * passthrough (see comment there). With no `<html>` from the root layout
 * and no segment layout above us, this page is responsible for the document
 * shell — including the brand logo, since there's no header/sidebar chrome to
 * carry it. Locale is resolved by `resolveNotFoundLocale` below (URL prefix →
 * cookie → browser language → HR default).
 */
export default async function NotFound() {
  const locale = await resolveNotFoundLocale(await getLocale());
  const t = await getTranslations({ locale, namespace: 'Errors.not_found' });

  return (
    <html lang={locale} suppressHydrationWarning>
      <AppDocumentBody>
        <main className="flex min-h-screen w-full items-center justify-center bg-background">
          <NotFoundContent
            logo={
              <Link href="/" aria-label={siteDetails.siteName}>
                <Image
                  src="/images/mfg-logo-mark.png"
                  alt={siteDetails.siteName}
                  width={64}
                  height={64}
                  priority
                  className="h-16 w-16 object-contain"
                />
              </Link>
            }
            eyebrow={t('eyebrow')}
            title={t('title')}
            description={t('description')}
            ctas={
              <>
                <Link href="/" className={notFoundCtaClasses.primary}>
                  {t('go_home')}
                </Link>
                <Link href="/home" className={notFoundCtaClasses.secondary}>
                  {t('go_dashboard')}
                </Link>
                <Link href="/contact" className={notFoundCtaClasses.secondary}>
                  {t('go_contact')}
                </Link>
              </>
            }
          />
        </main>
      </AppDocumentBody>
    </html>
  );
}
