/**
 * Locale-aware currency formatter. Prices are stored in cents.
 *
 * Rendering follows the locale's conventions, so Croatian shows `50 €`
 * (amount-first, non-breaking space) while English shows `€50`.
 * Falls back to a plain `amount currency` string for unknown currencies.
 */
export function formatPrice(cents: number, currency: string, locale: string): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}
