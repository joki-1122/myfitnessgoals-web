import { test, expect } from '@playwright/test';

/**
 * Branded 404 verification.
 *
 * Issue #150: ensure unknown URLs land on the branded 404 page instead of
 * Next.js's generic fallback, with a real HTTP 404 status and the right copy.
 *
 * Routing recap (under `localePrefix: 'as-needed'`, default HR): unknown URLs
 * never reach a per-locale page — `[locale]/[marketingSlug]` sets
 * `dynamicParams = false`, so an unknown slug bypasses the `[locale]` segment
 * entirely and renders the **root** `app/not-found.tsx`. That root page owns
 * its own document shell (logo included) and resolves locale in priority order:
 *
 *   1. URL prefix     — `/en/missing` is explicitly English.
 *   2. Explicit cookie — a *non-default* `NEXT_LOCALE` (the visitor switched
 *                        language via the picker / login) overrides everything.
 *   3. Browser        — `Accept-Language` for fresh visitors.
 *   4. HR default     — final fallback.
 *
 * The bare-URL default deliberately follows the visitor's language rather than
 * forcing HR: the 404 is `noindex`, so the Balkan-primary "bare = HR" SEO rule
 * (which exists for the indexed homepage) doesn't apply here. (Browser language
 * is set per-group via `test.use({ locale })`, the reliable way to drive the
 * server's `Accept-Language` in Playwright.)
 *
 * Lives alongside the admin specs because they share the existing Playwright +
 * Next dev + mock backend webServer setup in `playwright.config.ts`.
 */

const DESKTOP = { width: 1280, height: 800 } as const;
const MOBILE = { width: 390, height: 844 } as const; // iPhone 13/14 width.

test.describe('Branded 404 page', () => {
  test('Unknown URL under /en returns HTTP 404 with branded English content', async ({ page }) => {
    const response = await page.goto('/en/this-path-does-not-exist-xyz', {
      waitUntil: 'domcontentloaded',
    });
    expect(response, 'navigation response present').not.toBeNull();
    expect(response!.status(), 'response is HTTP 404').toBe(404);

    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to homepage' })).toBeVisible();
    await expect(page.locator('main')).toContainText('404');
  });

  test('Branded 404 renders the brand logo', async ({ page }) => {
    // Regression (#157): the root 404 has no header/sidebar chrome, so it must
    // render the brand logo itself rather than appearing as bare text. Logo is
    // locale-independent (alt is the site name in every language).
    const response = await page.goto('/yet-another-missing-xyz', {
      waitUntil: 'domcontentloaded',
    });
    expect(response!.status()).toBe(404);
    await expect(page.getByRole('img', { name: 'MyFitnessGoals' })).toBeVisible();
  });

  test('Unknown URL under /admin renders branded 404 with admin-aware copy', async ({ page }) => {
    const response = await page.goto('/admin/this-admin-page-does-not-exist', {
      waitUntil: 'domcontentloaded',
    });
    expect(response!.status()).toBe(404);

    await expect(
      page.getByRole('heading', { name: /Page not found|Stranica nije pronađena/ }),
    ).toBeVisible();
    // Root not-found ships "Go to homepage" — the in-shell `admin/not-found.tsx`
    // is only used for explicit notFound() calls inside the admin segment. The
    // critical guarantee for the issue is just: no generic Next.js 404.
    await expect(
      page.getByRole('link', { name: /Go to homepage|Idi na početnu stranicu/ }),
    ).toBeVisible();
  });

  test.describe('Croatian browser', () => {
    test.use({ locale: 'hr-HR' });

    test('Unknown bare URL returns HTTP 404 with Croatian content', async ({ page }) => {
      // No cookie → falls through to the browser language (hr) → HR copy.
      const response = await page.goto('/ovo-ne-postoji-xyz', { waitUntil: 'domcontentloaded' });
      expect(response!.status()).toBe(404);

      await expect(page.getByRole('heading', { name: 'Stranica nije pronađena' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Idi na početnu stranicu' })).toBeVisible();
    });

    test('Legacy /hr/<unknown> URL 301-redirects to the bare 404', async ({ page }) => {
      // Every legacy /hr/... URL Google indexed under the previous always-prefix
      // config redirects to the bare equivalent. Playwright follows the 301 and
      // the test sees the final 404 response; the HR browser keeps HR copy.
      const response = await page.goto('/hr/ovo-ne-postoji-xyz', { waitUntil: 'domcontentloaded' });
      expect(response!.status()).toBe(404);
      // Confirm the redirect landed on the bare URL.
      expect(new URL(page.url()).pathname).toBe('/ovo-ne-postoji-xyz');
      await expect(page.getByRole('heading', { name: 'Stranica nije pronađena' })).toBeVisible();
    });

    test('Explicit non-default NEXT_LOCALE cookie wins over the browser language', async ({
      page,
      context,
    }) => {
      // Croatian browser, but the visitor deliberately switched the site to
      // English earlier — that explicit choice is the stronger signal, so the
      // 404 is English despite the Croatian browser. (`en` is non-default:
      // next-intl auto-seeds the *default* locale into the request, so only a
      // non-default cookie is unambiguously a real choice.)
      await context.addCookies([
        { name: 'NEXT_LOCALE', value: 'en', url: 'http://localhost:3000' },
      ]);
      const response = await page.goto('/another-missing-path-xyz', {
        waitUntil: 'domcontentloaded',
      });
      expect(response!.status()).toBe(404);

      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    });
  });

  test.describe('English browser', () => {
    test.use({ locale: 'en-US' });

    test('Unknown bare URL returns HTTP 404 with English content', async ({ page }) => {
      // The common case the tester hit: an English visitor on a bare typo URL.
      // 404s are noindex, so we honour their browser language instead of HR.
      const response = await page.goto('/this-path-does-not-exist-xyz', {
        waitUntil: 'domcontentloaded',
      });
      expect(response!.status()).toBe(404);

      await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Go to homepage' })).toBeVisible();
    });
  });

  test('Mobile viewport — branded 404 stacks CTAs vertically and stays readable', async ({
    page,
  }) => {
    await page.setViewportSize(MOBILE);
    const response = await page.goto('/en/missing-on-mobile-xyz', {
      waitUntil: 'domcontentloaded',
    });
    expect(response!.status()).toBe(404);

    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Go to homepage' })).toBeVisible();

    // CTA row uses `flex-col` on mobile (`sm: flex-row`). Verify the primary
    // CTA sits above the secondary by comparing y-positions.
    const primary = page.getByRole('link', { name: 'Go to homepage' });
    const secondary = page.getByRole('link', { name: /Go to dashboard|View features/ }).first();
    const primaryBox = await primary.boundingBox();
    const secondaryBox = await secondary.boundingBox();
    expect(primaryBox).not.toBeNull();
    expect(secondaryBox).not.toBeNull();
    expect(primaryBox!.y).toBeLessThan(secondaryBox!.y);
  });

  test('Desktop viewport — CTAs sit on a single row', async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    const response = await page.goto('/en/missing-on-desktop-xyz', {
      waitUntil: 'domcontentloaded',
    });
    expect(response!.status()).toBe(404);

    const primary = page.getByRole('link', { name: 'Go to homepage' });
    const secondary = page.getByRole('link', { name: /Go to dashboard|View features/ }).first();
    const primaryBox = await primary.boundingBox();
    const secondaryBox = await secondary.boundingBox();
    expect(primaryBox).not.toBeNull();
    expect(secondaryBox).not.toBeNull();
    expect(Math.abs(primaryBox!.y - secondaryBox!.y)).toBeLessThan(8);
  });
});
