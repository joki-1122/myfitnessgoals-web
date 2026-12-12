import { Link } from '@/i18n/routing';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { Container } from '@/components/landing/Container';
import { siteDetails } from '@/data/landing/siteDetails';
import { routing } from '@/i18n/routing';
import { Metadata } from 'next';
import { buildHreflangLanguages } from '@/lib/hreflang';
import { localePrefix, ogLocale } from '@/lib/locale-path';

type Props = {
  params: Promise<{ locale: string }>;
};

// Single date constant used for both the on-page "last updated" string and
// the WebPage JSON-LD date fields. Bump when the policy actually changes.
const PRIVACY_LAST_MODIFIED = '2026-05-21';
const PRIVACY_PUBLISHED = '2024-01-01';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const pageT = await getTranslations({ locale, namespace: 'Metadata.pages.legal.privacy' });

  const title = pageT('title');
  const description = pageT('description');

  return {
    title,
    description,
    alternates: {
      canonical: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/privacy`,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/legal/privacy`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/privacy`,
    },
  };
}

export default async function PrivacyPolicyPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Legal.Privacy');
  const pageT = await getTranslations({ locale, namespace: 'Metadata.pages.legal.privacy' });

  const isHr = locale === 'hr';
  // Date formatting could also be handled by next-intl useFormatter but this is consistent with previous code for now
  const lastUpdated = isHr ? '27. ožujka 2026.' : 'March 27, 2026';
  const contactEmail = 'contact@example.com';

  const privacyUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/legal/privacy`;
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${privacyUrl}#webpage`,
    name: pageT('title'),
    description: pageT('description'),
    url: privacyUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    datePublished: PRIVACY_PUBLISHED,
    dateModified: PRIVACY_LAST_MODIFIED,
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${privacyUrl}#breadcrumb`,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isHr ? 'Početna' : 'Home',
        item: `${siteDetails.siteUrl}${localePrefix(locale)}`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isHr ? 'Pravno' : 'Legal',
        item: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/privacy`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: isHr ? 'Politika privatnosti' : 'Privacy Policy',
        item: privacyUrl,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <Header locale={locale} />
      <main className="pt-28 pb-20 bg-background min-h-screen">
        <Container>
          <article className="max-w-3xl mx-auto">
            {/* Hero Header */}
            <div className="text-center mb-12 pb-10 border-b border-border">
              <h1 className="text-[40px] font-light tracking-tight font-[family-name:var(--font-display)] text-foreground">
                {t('title')}
              </h1>
              <p className="mt-4 text-base text-muted-foreground">
                {t('last_updated', { date: lastUpdated })}
              </p>
            </div>

            {/* Content */}
            <div className="space-y-12">
              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('intro_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('intro_p1', { siteName: siteDetails.siteName })}</p>
                  <p>{t('intro_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('controller_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('controller_text')}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="font-normal text-foreground">Your Company</p>
                    <p className="text-foreground/80 mt-1">{t('country')}</p>
                    <p className="text-foreground/80 mt-1">
                      Email:{' '}
                      <a
                        href={`mailto:${contactEmail}`}
                        className="text-primary font-normal hover:underline"
                      >
                        {contactEmail}
                      </a>
                    </p>
                    <p className="text-foreground/80 mt-1">
                      {t('website')}:{' '}
                      <a
                        href="https://example.com/"
                        className="text-primary font-normal hover:underline"
                      >
                        https://example.com/
                      </a>
                    </p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('collection_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('collection_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <strong className="text-foreground">{t('collection_list_account')}</strong>{' '}
                      {t('collection_list_account_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('collection_list_profile')}</strong>{' '}
                      {t('collection_list_profile_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('collection_list_fitness')}</strong>{' '}
                      {t('collection_list_fitness_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">
                        {t('collection_list_communications')}
                      </strong>{' '}
                      {t('collection_list_communications_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('collection_list_technical')}</strong>{' '}
                      {t('collection_list_technical_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('collection_list_usage')}</strong>{' '}
                      {t('collection_list_usage_desc')}
                    </li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('legal_basis_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('legal_basis_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <strong className="text-foreground">{t('legal_basis_contract')}</strong>{' '}
                      {t('legal_basis_contract_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('legal_basis_consent')}</strong>{' '}
                      {t('legal_basis_consent_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('legal_basis_interest')}</strong>{' '}
                      {t('legal_basis_interest_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('legal_basis_obligation')}</strong>{' '}
                      {t('legal_basis_obligation_desc')}
                    </li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('health_data_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>
                    {t.rich('health_data_p1', {
                      strong: (chunks) => <strong className="text-foreground">{chunks}</strong>,
                    })}
                  </p>
                  <p>{t('health_data_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('chat_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('chat_p1')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('chat_list_legal')}</li>
                    <li>{t('chat_list_abuse')}</li>
                    <li>{t('chat_list_safety')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('usage_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('usage_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('usage_list_app')}</li>
                    <li>{t('usage_list_account')}</li>
                    <li>{t('usage_list_comms')}</li>
                    <li>{t('usage_list_notifications')}</li>
                    <li>{t('usage_list_experience')}</li>
                    <li>{t('usage_list_security')}</li>
                    <li>{t('usage_list_compliance')}</li>
                    <li>{t('usage_list_support')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('sharing_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('sharing_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <strong className="text-foreground">{t('sharing_list_cloud')}</strong>{' '}
                      {t('sharing_list_cloud_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('sharing_list_email')}</strong>{' '}
                      {t('sharing_list_email_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('sharing_list_analytics')}</strong>{' '}
                      {t('sharing_list_analytics_desc')}
                    </li>
                  </ul>
                  <p>{t('sharing_providers')}</p>
                  <p>{t('sharing_text_2')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('sharing_list_legal')}</li>
                    <li>{t('sharing_list_transfer')}</li>
                    <li>{t('sharing_list_consent')}</li>
                  </ul>
                  <p>{t('sharing_p3')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('retention_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('retention_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <strong className="text-foreground">{t('retention_list_account')}</strong>{' '}
                      {t('retention_list_account_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('retention_list_fitness')}</strong>{' '}
                      {t('retention_list_fitness_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('retention_list_chat')}</strong>{' '}
                      {t('retention_list_chat_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('retention_list_transaction')}</strong>{' '}
                      {t('retention_list_transaction_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('retention_list_technical')}</strong>{' '}
                      {t('retention_list_technical_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('retention_list_backup')}</strong>{' '}
                      {t('retention_list_backup_desc')}
                    </li>
                  </ul>
                  <p>{t('retention_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('rights_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('rights_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>
                      <strong className="text-foreground">{t('rights_list_access')}</strong>{' '}
                      {t('rights_list_access_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_rectification')}</strong>{' '}
                      {t('rights_list_rectification_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_erasure')}</strong>{' '}
                      {t('rights_list_erasure_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_restriction')}</strong>{' '}
                      {t('rights_list_restriction_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_portability')}</strong>{' '}
                      {t('rights_list_portability_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_object')}</strong>{' '}
                      {t('rights_list_object_desc')}
                    </li>
                    <li>
                      <strong className="text-foreground">{t('rights_list_withdraw')}</strong>{' '}
                      {t('rights_list_withdraw_desc')}
                    </li>
                  </ul>
                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('rights_exercise_title')}
                  </h3>
                  <p>
                    {t.rich('rights_exercise_text', {
                      email: contactEmail,
                      strong: (chunks) => <strong className="text-foreground">{chunks}</strong>,
                      emailLink: (chunks) => (
                        <a
                          href={`mailto:${contactEmail}`}
                          className="text-primary font-normal hover:underline"
                        >
                          {chunks}
                        </a>
                      ),
                    })}
                  </p>
                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('rights_complaint_title')}
                  </h3>
                  <p>{t('rights_complaint_text')}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="font-normal text-foreground">
                      Agencija za zaštitu osobnih podataka (AZOP)
                    </p>
                    <p className="text-foreground/80 mt-1">
                      Selska cesta 136, 10000 Zagreb, {t('country')}
                    </p>
                    <p className="text-foreground/80 mt-1">
                      Email:{' '}
                      <a
                        href="mailto:azop@azop.hr"
                        className="text-primary font-normal hover:underline"
                      >
                        azop@azop.hr
                      </a>
                    </p>
                    <p className="text-foreground/80 mt-1">
                      {t('website')}:{' '}
                      <a
                        href="https://azop.hr"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary font-normal hover:underline"
                      >
                        www.azop.hr
                      </a>
                    </p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('transfers_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('transfers_p1')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('transfers_list_scc')}</li>
                    <li>{t('transfers_list_adequacy')}</li>
                    <li>{t('transfers_list_tia')}</li>
                  </ul>
                  <p>{t('transfers_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('automated_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('automated_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('cookies_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('cookies_p1')}</p>
                  <p>{t('cookies_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('security_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('security_p1')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('security_list_crypto')}</li>
                    <li>{t('security_list_auth')}</li>
                    <li>{t('security_list_control')}</li>
                    <li>{t('security_list_audit')}</li>
                    <li>{t('security_list_incident')}</li>
                  </ul>
                  <p>{t('security_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('children_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('children_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('changes_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('changes_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('changes_list_date')}</li>
                    <li>{t('changes_list_email')}</li>
                    <li>{t('changes_list_app')}</li>
                  </ul>
                  <p>{t('changes_p2')}</p>
                </div>
              </section>

              <section>
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('contact_title')}
                </h2>
                <div className="text-foreground leading-relaxed space-y-4">
                  <p>{t('contact_text')}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="font-normal text-foreground">Your Company</p>
                    <p className="text-foreground/80 mt-1">
                      Email:{' '}
                      <a
                        href={`mailto:${contactEmail}`}
                        className="text-primary font-normal hover:underline"
                      >
                        {contactEmail}
                      </a>
                    </p>
                    <p className="text-foreground/80 mt-1">
                      {t('website')}:{' '}
                      <a
                        href="https://example.com/"
                        className="text-primary font-normal hover:underline"
                      >
                        https://example.com/
                      </a>
                    </p>
                  </div>
                  <p>{t('contact_note')}</p>
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="mt-16 pt-10 border-t border-border">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t('footer_text', { siteName: siteDetails.siteName })}
                <Link href="/legal/terms" className="text-primary font-normal hover:underline">
                  {t('terms_link')}
                </Link>
                .
              </p>
            </div>
          </article>
        </Container>
      </main>
      <Footer locale={locale} />
    </>
  );
}
