import { test, expect } from '@playwright/test';

/**
 * Branded 404 page for unknown public URLs.
 *
 * An unknown bare URL (no /en prefix) falls through to the root
 * `app/not-found.tsx`. Its copy follows the visitor's language — here we pin
 * the browser to Croatian so the copy is Croatian (see not-found.spec.ts in
 * tests/admin for the full URL → cookie → browser → HR priority coverage).
 *
 * Whatever the locale, the page must render the brand logo, not bare text.
 */
test.describe('branded 404', () => {
  test.use({ locale: 'hr-HR' }); // Croatian browser → Croatian 404 copy.

  test('shows the brand logo and 404 copy for an unknown URL', async ({ page }) => {
    const response = await page.goto('/akjcne');
    expect(response!.status()).toBe(404);

    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Stranica nije pronađena' })).toBeVisible();
    // Regression (#157): the branded 404 must render the brand logo.
    await expect(page.getByRole('img', { name: 'MyFitnessGoals' })).toBeVisible();
  });
});
