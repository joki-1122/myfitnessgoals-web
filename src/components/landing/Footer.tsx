import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/routing';
import { getSeoToolsIndexPath } from '@/data/tools';
import { seoPages } from '@/data/seo-pages';
import { siteDetails } from '@/data/landing/siteDetails';
import { Container } from './Container';
import { AppLogo } from '@/components/app-logo';

interface FooterProps {
  locale: string;
}

export async function Footer({ locale }: FooterProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.footer' });
  const menuT = await getTranslations({ locale, namespace: 'Landing.menu' });
  const navigationT = await getTranslations({ locale, namespace: 'Landing.navigation' });
  const siteName = siteDetails.siteName;
  const toolsPath = getSeoToolsIndexPath(locale === 'hr' ? 'hr' : 'en').replace(`/${locale}`, '');
  const typedLocale = locale as 'hr' | 'en';
  const seoPageBySlug = (id: string) => {
    const page = seoPages.find((p) => p.id === id);
    return page ? page.slugs[typedLocale] : '';
  };
  const productLinks = [
    { href: '/features', label: menuT('features'), ariaLabel: navigationT('features_aria') },
    {
      href: `/${seoPageBySlug('workout-tracker')}`,
      label: t('workout_tracker'),
      ariaLabel: t('workout_tracker_aria'),
    },
    {
      href: `/${seoPageBySlug('workout-planner')}`,
      label: t('workout_planner'),
      ariaLabel: t('workout_planner_aria'),
    },
    {
      href: `/${seoPageBySlug('personal-trainer-software')}`,
      label: t('trainer_software'),
      ariaLabel: t('trainer_software_aria'),
    },
    {
      href: `/${seoPageBySlug('client-progress-tracking')}`,
      label: t('client_progress'),
      ariaLabel: t('client_progress_aria'),
    },
    {
      href: `/${seoPageBySlug('online-coaching-platform')}`,
      label: t('online_coaching'),
      ariaLabel: t('online_coaching_aria'),
    },
    {
      href: `/${seoPageBySlug('find-personal-trainer')}`,
      label: t('find_trainer'),
      ariaLabel: t('find_trainer_aria'),
    },
    { href: toolsPath, label: menuT('tools'), ariaLabel: navigationT('tools_aria') },
  ];

  return (
    <footer
      className="border-t border-border bg-card py-16 dark:bg-background"
      role="contentinfo"
      aria-label={t('aria_label')}
    >
      <Container>
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-12">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link
              href="/"
              className="flex items-center gap-3 mb-6"
              aria-label={t('home_aria', { siteName })}
            >
              {siteDetails.logoUrl && (
                <div className="flex aspect-square size-12 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm">
                  <AppLogo width={44} height={44} className="h-11 w-11" />
                </div>
              )}
              <span className="text-xl font-normal text-foreground">{siteDetails.siteName}</span>
            </Link>
            <p className="text-muted-foreground text-sm max-w-sm mb-6 leading-relaxed">
              {t('about')}
            </p>
          </div>

          {/* Product Links */}
          <nav aria-label={t('product_nav_aria')}>
            <h3 className="font-light text-foreground mb-4">{t('product')}</h3>
            <ul className="space-y-3">
              {productLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                    aria-label={link.ariaLabel}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company Links */}
          <nav aria-label={t('company_nav_aria')}>
            <h3 className="font-light text-foreground mb-4">{t('company')}</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/contact"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  aria-label={navigationT('contact_aria')}
                >
                  {menuT('contact')}
                </Link>
              </li>
              <li>
                <Link
                  href="/blog"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  aria-label={navigationT('blog_aria')}
                >
                  {menuT('blog')}
                </Link>
              </li>
              <li>
                <Link
                  href="/faq"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  aria-label={navigationT('faq_aria')}
                >
                  {menuT('faq')}
                </Link>
              </li>
            </ul>
          </nav>

          {/* Legal Links */}
          <nav aria-label={t('legal_nav_aria')}>
            <h3 className="font-light text-foreground mb-4">{t('legal')}</h3>
            <ul className="space-y-3">
              <li>
                <Link
                  href="/legal/privacy"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  aria-label={t('privacy_aria')}
                >
                  {t('privacy_policy')}
                </Link>
              </li>
              <li>
                <Link
                  href="/legal/terms"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  aria-label={t('terms_aria')}
                >
                  {t('terms_of_service')}
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="border-t border-border mt-12 pt-8">
          <p className="text-sm text-muted-foreground text-center sm:text-left">
            {t('copyright', { year: new Date().getFullYear() })}
            {' · '}
            {t('built_by')}
            <a
              href="https://example.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground hover:text-primary transition-colors"
            >
              Your Company
            </a>
          </p>
        </div>
      </Container>
    </footer>
  );
}
