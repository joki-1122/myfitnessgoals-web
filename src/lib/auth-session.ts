import { getClientProfile, getProfile, getSubscriptionStatus } from '@/lib/services';
import { getHomeRoute, type AccountType } from '@/lib/account-utils';
import { readLocaleCookieClient, setLocaleCookieClient } from '@/lib/locale-cookie';

export const PHONE_VIEWPORT_MAX_WIDTH = 767;

/** Phones use the mobile app instead of the web app. */
export function isPhoneLoginBlocked() {
  if (typeof window === 'undefined') return false;

  const userAgent = navigator.userAgent;
  const isPhoneUserAgent = /iPhone|iPod|Android.*Mobile|Mobile.*Android/i.test(userAgent);
  const isPhoneSizedTouchViewport = window.matchMedia(
    `(max-width: ${PHONE_VIEWPORT_MAX_WIDTH}px) and (pointer: coarse)`,
  ).matches;

  return isPhoneUserAgent || isPhoneSizedTouchViewport;
}

/** Token body returned by login and (since #355) registration. */
export type AuthTokens = {
  auth_token: string;
  refresh_token: string;
  account_type: string;
  email_confirmed?: boolean;
};

/**
 * Stores the session and returns the route to open. Shared by login and
 * registration (new users are logged in straight away, #355).
 *
 * Trainers without an active subscription (and without free access) land on
 * /billing. A failed status check is non-fatal.
 */
export async function completeSignIn(tokens: AuthTokens, locale: string): Promise<string> {
  localStorage.setItem('accessToken', tokens.auth_token);
  localStorage.setItem('refreshToken', tokens.refresh_token);

  const accountType: AccountType =
    tokens.account_type === 'athlete' || tokens.account_type === 'client' ? 'athlete' : 'trainer';
  localStorage.setItem('accountType', accountType);

  const userResponse =
    accountType === 'athlete' ? await getClientProfile(locale) : await getProfile(locale);
  const userData = userResponse.data;
  localStorage.setItem('user_id', userData.id);
  localStorage.setItem('first_name', userData.first_name);
  localStorage.setItem('last_name', userData.last_name);
  localStorage.setItem('sex', userData.sex);
  localStorage.setItem('date_of_birth', userData.date_of_birth);

  // Seed the locale cookie from the URL only on the user's first interaction.
  if (!readLocaleCookieClient()) {
    setLocaleCookieClient(locale);
  }

  if (accountType === 'trainer') {
    try {
      const status = (await getSubscriptionStatus(locale)).data;
      if (!status.is_active && !status.has_free_access) {
        return '/billing';
      }
    } catch {
      // best-effort
    }
  }

  return getHomeRoute(accountType);
}

/** Clears a partially stored session after a failed sign-in. */
export function clearSession() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
}
