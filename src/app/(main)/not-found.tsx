import type { Metadata } from 'next';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { NotFoundContent, notFoundCtaClasses } from '@/components/not-found-content';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

/**
 * Branded 404 for `notFound()` calls inside the authenticated app shell.
 *
 * Per Next.js routing: unmatched URLs (e.g. `/home/garbage`) bubble all the
 * way to the **root** `app/not-found.tsx` — they do not stop here. This file
 * only fires when a server component inside `(main)` explicitly throws
 * `notFound()` (none do today, but this stays as a defensive shield so that
 * future detail pages — `routines/[id]`, `client/[id]`, etc. — show the
 * in-shell 404 with sidebar + "Go to dashboard" CTAs instead of falling
 * through to the root page's homepage-oriented copy).
 *
 * The parent `(main)/layout.tsx` wraps this with `ProtectedRoute` + sidebar,
 * so we only render the central recovery content here.
 */
export default async function NotFound() {
  const t = await getTranslations('Errors.not_found');

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] w-full items-center justify-center bg-dashboard">
      <NotFoundContent
        eyebrow={t('eyebrow')}
        title={t('title')}
        description={t('description')}
        ctas={
          <>
            <Link href="/home" className={notFoundCtaClasses.primary}>
              {t('go_dashboard')}
            </Link>
            <Link href="/workouts" className={notFoundCtaClasses.secondary}>
              {t('go_workouts')}
            </Link>
          </>
        }
      />
    </div>
  );
}
