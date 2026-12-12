'use client';

import { Link, usePathname } from '@/i18n/routing';
import { useTranslations } from 'next-intl';

export function AuthFooter() {
  const pathname = usePathname();
  const t = useTranslations('Login');
  const isRegisterPage = pathname?.includes('/register');

  // Only show footer on register page (login page doesn't need register link - registration is done in app)
  if (!isRegisterPage) {
    return null;
  }

  return (
    <div className="mt-12 pt-8 border-t border-border">
      <p className="text-center text-sm text-muted-foreground">
        {t('Already have account')}{' '}
        <Link
          href="/login"
          className="text-primary font-light hover:underline underline-offset-4 transition-colors"
        >
          {t('Sign in')}
        </Link>
      </p>
    </div>
  );
}
