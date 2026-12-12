import { getRequestConfig } from 'next-intl/server';
import { cookies, headers } from 'next/headers';
import { routing } from '@/i18n/routing';

export default getRequestConfig(async ({ requestLocale }) => {
  // First, try to get locale from the URL (set by middleware for public routes)
  let locale = await requestLocale;

  // If no locale from URL, check cookie (for main app routes)
  if (!locale) {
    const cookieStore = await cookies();
    const cookieLocale = cookieStore.get('NEXT_LOCALE')?.value;

    if (
      cookieLocale &&
      routing.locales.includes(cookieLocale as (typeof routing.locales)[number])
    ) {
      locale = cookieLocale;
    }
  }

  // If still no locale, check browser Accept-Language header
  if (!locale) {
    const headersList = await headers();
    const acceptLanguageHeader = headersList.get('accept-language');
    const browserLocale = acceptLanguageHeader?.split(',')[0]?.split('-')[0];

    if (
      browserLocale &&
      routing.locales.includes(browserLocale as (typeof routing.locales)[number])
    ) {
      locale = browserLocale;
    }
  }

  // Default to 'en' if no valid locale found
  if (!locale || !routing.locales.includes(locale as (typeof routing.locales)[number])) {
    locale = routing.defaultLocale;
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
