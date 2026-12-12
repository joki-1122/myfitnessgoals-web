import { test, expect } from '@playwright/test';
import { attachAdminSession } from './fixtures/adminSession';

/** Every admin route we audit. */
const PAGES: { name: string; path: string }[] = [
  { name: 'overview', path: '/admin' },
  { name: 'clients', path: '/admin/clients' },
  { name: 'exercises', path: '/admin/exercises' },
  { name: 'trainer-tags', path: '/admin/trainer-tags' },
  { name: 'actions', path: '/admin/actions' },
  { name: 'affiliates', path: '/admin/affiliates' },
  { name: 'webhooks', path: '/admin/webhooks' },
  { name: 'failed-payments', path: '/admin/failed-payments' },
  { name: 'billing', path: '/admin/billing' },
  { name: 'deletions', path: '/admin/deletions' },
];

test.describe('Admin dashboard visual audit', () => {
  test.beforeEach(async ({ context }) => {
    // Both SSR and client traffic go through the Node mock server (see
    // tests/admin/mockServer.ts). Don't add a `page.route()` here — the
    // earlier version of this file did, and it shadowed the Node mock with
    // a stale paginated-empty fallback that left every populated page
    // looking empty.
    await attachAdminSession(context);
  });

  for (const p of PAGES) {
    test(`renders ${p.name}`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`);
      });
      await page.goto(p.path, { waitUntil: 'domcontentloaded' });
      // Wait for any data fetch to settle. networkidle is unreliable against
      // `next dev` (long-lived HMR websockets), so we wait for every
      // loading-indicator element to detach. Some pages render multiple
      // (table tbody + stats card), so we wait for them all, not just the
      // first.
      await page.waitForLoadState('load').catch(() => {});
      const loadingLocators = page.getByText(/^Loading[…\.]*$/i);
      const loadingCount = await loadingLocators.count();
      for (let i = 0; i < loadingCount; i += 1) {
        await loadingLocators
          .nth(i)
          .waitFor({ state: 'detached', timeout: 10_000 })
          .catch(() => {});
      }
      // Settle a moment for charts, counters, and post-fetch re-renders.
      await page.waitForTimeout(1200);
      await page.screenshot({
        path: `tests/admin/screenshots/${p.name}.png`,
        fullPage: true,
      });
      // Header should never collide with body content (issue from screenshot).
      // A sticky header with proper background masks rows behind it.
      const stickyHeaderCount = await page.locator('thead.sticky').count();
      if (stickyHeaderCount > 0) {
        // Scroll the table container to push first row under the header so we
        // can verify the sticky header is fully opaque.
        await page.evaluate(() => {
          document.querySelectorAll<HTMLElement>('thead.sticky').forEach((th) => {
            const container = th.closest('[class*="overflow-auto"]') as HTMLElement | null;
            container?.scrollTo({ top: 80, behavior: 'instant' as ScrollBehavior });
          });
        });
        await page.waitForTimeout(150);
        await page.screenshot({
          path: `tests/admin/screenshots/${p.name}-scrolled.png`,
          fullPage: true,
        });
      }
      expect(page.url()).not.toContain('/admin/login');
      // Surface client-side errors so a broken page doesn't pass silently.
      const isAppError = await page
        .getByText(/Application error: a client-side exception/i)
        .isVisible()
        .catch(() => false);
      if (isAppError || errors.length) {
        console.warn(`[${p.name}] errors:`, errors.slice(0, 6));
      }
      expect.soft(isAppError, `app error on ${p.name}`).toBe(false);
    });
  }

  // Issue #180: clients with a profile picture show the photo; clients without
  // one keep the initials placeholder. mockData seeds client-0 with a picture
  // URL and leaves every other client null.
  test('clients list shows profile pictures with initials fallback', async ({ page }) => {
    // Serve a real 1x1 PNG for the seeded avatar URL so Radix's Avatar resolves
    // the image to its loaded state (a non-resolving URL would fall back to
    // initials and we couldn't assert the picture path). Scoped to the image
    // host only, so it never shadows the Node API mock.
    const onePxPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64',
    );
    await page.route('https://example.com/avatars/**', (route) =>
      route.fulfill({ contentType: 'image/png', body: onePxPng }),
    );

    await page.goto('/admin/clients', { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('load').catch(() => {});
    await page
      .getByText(/^Loading[…\.]*$/i)
      .first()
      .waitFor({ state: 'detached', timeout: 10_000 })
      .catch(() => {});

    // Client0 has a picture → an <img> with the client's name as alt text.
    const pictured = page.getByRole('img', { name: 'Client0 Lastname0' });
    await expect(pictured).toBeVisible();

    // Client1 has no picture → initials placeholder, no <img> in its avatar.
    const client1Row = page.getByRole('row').filter({ hasText: 'client1@example.com' });
    await expect(client1Row.getByRole('img')).toHaveCount(0);
    await expect(client1Row.getByText('CL', { exact: true })).toBeVisible();
  });
});
