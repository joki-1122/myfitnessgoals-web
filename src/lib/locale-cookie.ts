// One year. The language preference is per-device and should survive browser restarts.
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// next-intl middleware reads this cookie to pick the URL locale prefix, and
// the app reads it for non-prefixed routes — keeping a single source of truth
// avoids drift between landing-page navigation and post-login routing.
export const LOCALE_COOKIE_NAME = 'NEXT_LOCALE';

export const LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'hr', name: 'Hrvatski', flag: '🇭🇷' },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

export function setLocaleCookieClient(locale: string): void {
  if (typeof document === 'undefined') return;
  const isHttps = typeof location !== 'undefined' && location.protocol === 'https:';
  const secure = isHttps ? ' Secure;' : '';
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE};${secure} SameSite=Lax`;
}

export function readLocaleCookieClient(): string | undefined {
  if (typeof document === 'undefined') return undefined;
  return document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${LOCALE_COOKIE_NAME}=`))
    ?.split('=')[1];
}
