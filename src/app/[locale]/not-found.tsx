import { Metadata } from 'next';
import { getLocale, getTranslations, setRequestLocale } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Link } from '@/i18n/routing';
import { NotFoundContent, notFoundCtaClasses } from '@/components/not-found-content';

export const metadata: Metadata = {
  title: 'Page Not Found',
  robots: { index: false, follow: false },
};

export default async function NotFound() {
  const locale = await getLocale();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: 'Errors.not_found' });

  return (
    <>
      <Header locale={locale} />
      <main className="min-h-screen bg-background pt-24 pb-20">
        <NotFoundContent
          eyebrow={t('eyebrow')}
          title={t('title')}
          description={t('description')}
          ctas={
            <>
              <Link href="/" className={notFoundCtaClasses.primary}>
                {t('go_home')}
              </Link>
              <Link href="/features" className={notFoundCtaClasses.secondary}>
                {t('go_features')}
              </Link>
              <Link href="/contact" className={notFoundCtaClasses.secondary}>
                {t('go_contact')}
              </Link>
            </>
          }
        />
      </main>
      <Footer locale={locale} />
    </>
  );
}
