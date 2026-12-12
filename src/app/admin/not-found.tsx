import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { NotFoundContent, notFoundCtaClasses } from '@/components/not-found-content';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

/**
 * Branded 404 for `notFound()` calls inside the admin segment.
 *
 * Per Next.js routing: unmatched URLs (e.g. `/admin/garbage`) bubble all the
 * way to the **root** `app/not-found.tsx` — they do not stop here. This file
 * only fires when a server component inside `admin/` explicitly throws
 * `notFound()` (none do today, but it stays as a defensive shield: when a
 * future admin detail page — `clients/[id]`, `webhooks/[id]`, etc. — needs
 * to 404, this gives it admin-appropriate CTAs ("Go to admin dashboard")
 * instead of the root page's homepage-oriented copy).
 *
 * Renders without the `(dashboard)` chrome on purpose so unauthenticated
 * visitors still see a recoverable page rather than being bounced through
 * auth on a bad URL.
 */
export default async function NotFound() {
  const t = await getTranslations('Errors.not_found');

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-background">
      <NotFoundContent
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        ctas={
          <>
            <Link href="/admin" className={notFoundCtaClasses.primary}>
              {t('go_admin_dashboard')}
            </Link>
            <Link href="/" className={notFoundCtaClasses.secondary}>
              {t('go_home')}
            </Link>
          </>
        }
      />
    </main>
  );
}
