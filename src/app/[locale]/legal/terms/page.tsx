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
// the WebPage JSON-LD date fields. Bump when terms actually change.
const TERMS_LAST_MODIFIED = '2026-05-21';
const TERMS_PUBLISHED = '2024-01-01';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const pageT = await getTranslations({ locale, namespace: 'Metadata.pages.legal.terms' });

  const title = pageT('title');
  const description = pageT('description');

  return {
    title,
    description,
    alternates: {
      canonical: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/terms`,
      languages: buildHreflangLanguages(
        (lang) => `${siteDetails.siteUrl}${localePrefix(lang)}/legal/terms`,
      ),
    },
    openGraph: {
      locale: ogLocale(locale),
      siteName: siteDetails.siteName,
      title,
      description,
      url: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/terms`,
    },
  };
}

export default async function TermsOfServicePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Legal.Terms');
  const pageT = await getTranslations({ locale, namespace: 'Metadata.pages.legal.terms' });

  const isHr = locale === 'hr';
  const lastUpdated = isHr ? '27. ožujka 2026.' : 'March 27, 2026';
  const contactEmail = 'contact@example.com';

  const termsUrl = `${siteDetails.siteUrl}${localePrefix(locale)}/legal/terms`;
  const webPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${termsUrl}#webpage`,
    name: pageT('title'),
    description: pageT('description'),
    url: termsUrl,
    inLanguage: locale,
    isPartOf: { '@id': `${siteDetails.siteUrl}/#website` },
    datePublished: TERMS_PUBLISHED,
    dateModified: TERMS_LAST_MODIFIED,
    publisher: { '@id': `${siteDetails.siteUrl}/#organization` },
  };
  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    '@id': `${termsUrl}#breadcrumb`,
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
        item: `${siteDetails.siteUrl}${localePrefix(locale)}/legal/terms`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: isHr ? 'Uvjeti korištenja' : 'Terms of Service',
        item: termsUrl,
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

            {/* Important Notice Banner */}
            <div className="bg-primary/5 border-l-4 border-primary rounded-r-lg p-6 mb-14">
              <p className="text-base text-foreground font-light mb-2">
                {t('important_banner_title')}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t('important_banner_text', { siteName: siteDetails.siteName })}
                <Link href="/legal/privacy" className="text-primary font-normal hover:underline">
                  {t('privacy_policy_link')}
                </Link>
                {t('important_banner_text_2')}
              </p>
            </div>

            {/* Content */}
            <div className="space-y-12">
              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('provider_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('provider_p1', { siteName: siteDetails.siteName })}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="font-normal text-foreground">Your Company</p>
                    <p className="text-foreground/80 mt-1">{isHr ? 'Hrvatska' : 'Croatia'}</p>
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
                      {isHr ? 'Web stranica' : 'Website'}:{' '}
                      <a
                        href="https://example.com/"
                        className="text-primary font-normal hover:underline"
                      >
                        https://example.com/
                      </a>
                    </p>
                  </div>
                  <p className="text-muted-foreground">{t('provider_p2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('agreement_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('agreement_p1', { siteName: siteDetails.siteName })}</p>
                  <p>{t('agreement_p2')}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="text-sm font-light text-foreground">{t('agreement_p3_strong')}</p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('description_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('description_p1', { siteName: siteDetails.siteName })}</p>
                  <ul className="list-disc pl-6 space-y-2 text-foreground/90">
                    <li>{t('description_list_routines')}</li>
                    <li>{t('description_list_progress')}</li>
                    <li>{t('description_list_trainer')}</li>
                    <li>{t('description_list_chat')}</li>
                    <li>{t('description_list_media')}</li>
                    <li>{t('description_list_storage')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('accounts_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('account_creation_title')}
                  </h3>
                  <p>{t('account_creation_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('account_security_title')}
                  </h3>
                  <p>{t('account_security_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('age_requirements_title')}
                  </h3>
                  <p>{t('age_requirements_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('one_account_title')}
                  </h3>
                  <p>{t('one_account_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('user_content_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('user_content_def_title')}
                  </h3>
                  <p>{t('user_content_def_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('user_content_list_chat')}</li>
                    <li>{t('user_content_list_photos')}</li>
                    <li>{t('user_content_list_workout')}</li>
                    <li>{t('user_content_list_profile')}</li>
                    <li>{t('user_content_list_comments')}</li>
                    <li>{t('user_content_list_other')}</li>
                  </ul>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('user_content_resp_title')}
                  </h3>
                  <p>
                    <strong className="text-foreground">{t('user_content_resp_strong')}</strong>{' '}
                    {t('user_content_resp_text')}
                  </p>
                  <p>{t('user_content_resp_warrant')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('user_content_list_own')}</li>
                    <li>{t('user_content_list_violate')}</li>
                    <li>{t('user_content_list_comply')}</li>
                    <li>{t('user_content_list_consent')}</li>
                  </ul>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('user_content_license_title')}
                  </h3>
                  <p>{t('user_content_license_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('user_content_endorse_title')}
                  </h3>
                  <p>{t('user_content_endorse_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('user_comms_title')}
                  </h3>
                  <p>{t('user_comms_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('user_comms_list_monitor')}</li>
                    <li>{t('user_comms_list_resp')}</li>
                    <li>{t('user_comms_list_store')}</li>
                    <li>{t('user_comms_list_illegal')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('prohibited_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>
                    <strong className="text-foreground">{t('prohibited_intro')}</strong>
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('prohibited_list_illegal')}</li>
                    <li>{t('prohibited_list_porn')}</li>
                    <li>{t('prohibited_list_violence')}</li>
                    <li>{t('prohibited_list_nudity')}</li>
                    <li>{t('prohibited_list_racism')}</li>
                    <li>{t('prohibited_list_harass')}</li>
                    <li>{t('prohibited_list_ip')}</li>
                    <li>{t('prohibited_list_spam')}</li>
                    <li>{t('prohibited_list_impersonate')}</li>
                    <li>{t('prohibited_list_malware')}</li>
                    <li>{t('prohibited_list_privacy')}</li>
                    <li>{t('prohibited_list_minors')}</li>
                    <li>{t('prohibited_list_illegal_acts')}</li>
                    <li>{t('prohibited_list_interfere')}</li>
                  </ul>
                  <div className="bg-destructive/5 border-l-4 border-destructive/60 rounded-r-lg p-4 not-prose">
                    <p className="text-sm font-normal text-foreground">{t('prohibited_warning')}</p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('moderation_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('moderation_remove_title')}
                  </h3>
                  <p>{t('moderation_remove_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('moderation_report_title')}
                  </h3>
                  <p>
                    {t.rich('moderation_report_text', {
                      email: contactEmail,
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
                    {t('moderation_appeal_title')}
                  </h3>
                  <p>
                    {t.rich('moderation_appeal_text', {
                      email: contactEmail,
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
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('copyright_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('copyright_respect_title')}
                  </h3>
                  <p>{t('copyright_respect_text')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('copyright_report_title')}
                  </h3>
                  <p>{t('copyright_report_intro')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('copyright_list_id')}</li>
                    <li>{t('copyright_list_material')}</li>
                    <li>{t('copyright_list_contact')}</li>
                    <li>{t('copyright_list_goodfaith')}</li>
                    <li>{t('copyright_list_accurate')}</li>
                  </ul>
                  <p>
                    {t('copyright_contact_text')}{' '}
                    <a
                      href={`mailto:${contactEmail}`}
                      className="text-primary font-normal hover:underline"
                    >
                      {contactEmail}
                    </a>
                  </p>

                  <h3 className="text-lg font-light text-foreground mt-6">{t('our_ip_title')}</h3>
                  <p>{t('our_ip_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('acceptable_use_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('acceptable_use_intro')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('acceptable_use_list_unlawful')}</li>
                    <li>{t('acceptable_use_list_access')}</li>
                    <li>{t('acceptable_use_list_disrupt')}</li>
                    <li>{t('acceptable_use_list_malware')}</li>
                    <li>{t('acceptable_use_list_harm')}</li>
                    <li>{t('acceptable_use_list_impersonate')}</li>
                    <li>{t('acceptable_use_list_bots')}</li>
                    <li>{t('acceptable_use_list_reverse')}</li>
                    <li>{t('acceptable_use_list_harvest')}</li>
                    <li>{t('acceptable_use_list_spam')}</li>
                    <li>{t('acceptable_use_list_circumvent')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('third_party_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('third_party_text_1')}</p>
                  <p>{t('third_party_text_2')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('health_disclaimer_title')}
                </h2>
                <div className="bg-warning/5 border-l-4 border-warning/60 rounded-r-lg p-5 not-prose mb-4">
                  <p className="text-sm font-normal text-foreground">
                    {t('health_disclaimer_strong')}
                  </p>
                  <p className="text-sm text-foreground/80 mt-2">{t('health_disclaimer_text_1')}</p>
                </div>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('health_disclaimer_text_2')}</p>
                  <p>{t('health_disclaimer_text_3')}</p>
                  <p>{t('health_disclaimer_text_4')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('warranty_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('warranty_text_1')}</p>
                  <p>{t('warranty_intro')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('warranty_list_secure')}</li>
                    <li>{t('warranty_list_defects')}</li>
                    <li>{t('warranty_list_virus')}</li>
                    <li>{t('warranty_list_content')}</li>
                  </ul>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="text-sm">
                      <span className="font-normal text-foreground">
                        {t('warranty_consumer_title')}
                      </span>{' '}
                      <span className="text-foreground/80">{t('warranty_consumer_text')}</span>
                    </p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('liability_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('liability_text_1')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('liability_list_profits')}</li>
                    <li>{t('liability_list_access')}</li>
                    <li>{t('liability_list_conduct')}</li>
                    <li>{t('liability_list_content')}</li>
                    <li>{t('liability_list_unauth')}</li>
                  </ul>
                  <p>{t('liability_total')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('liability_non_excludable_title')}
                  </h3>
                  <p>
                    <strong className="text-foreground">
                      {t('liability_non_excludable_intro')}
                    </strong>
                  </p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('liability_list_death')}</li>
                    <li>{t('liability_list_fraud')}</li>
                    <li>{t('liability_list_gross')}</li>
                    <li>{t('liability_list_other')}</li>
                  </ul>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('indemnification_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('indemnification_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('indemnification_list_content')}</li>
                    <li>{t('indemnification_list_violation')}</li>
                    <li>{t('indemnification_list_rights')}</li>
                    <li>{t('indemnification_list_laws')}</li>
                  </ul>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="text-sm">
                      <span className="font-normal text-foreground">
                        {t('indemnification_consumer_title')}
                      </span>{' '}
                      <span className="text-foreground/80">
                        {t('indemnification_consumer_text')}
                      </span>
                    </p>
                  </div>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('dispute_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('dispute_informal_title')}
                  </h3>
                  <p>
                    {t.rich('dispute_informal_text', {
                      email: contactEmail,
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
                    {t('dispute_odr_title')}
                  </h3>
                  <p>
                    {t('dispute_odr_text')}
                    <a
                      href="https://ec.europa.eu/consumers/odr"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary font-normal hover:underline"
                    >
                      https://ec.europa.eu/consumers/odr
                    </a>
                  </p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('dispute_consumer_title')}
                  </h3>
                  <p>{t('dispute_consumer_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('termination_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <h3 className="text-lg font-light text-foreground mt-2">
                    {t('termination_us_title')}
                  </h3>
                  <p>{t('termination_us_text_1')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('termination_list_breach')}</li>
                    <li>{t('termination_list_prohibited')}</li>
                    <li>{t('termination_list_harass')}</li>
                    <li>{t('termination_list_fraud')}</li>
                  </ul>
                  <p>{t('termination_us_text_2')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('termination_you_title')}
                  </h3>
                  <p>
                    {t('termination_you_text')}
                    <Link
                      href="/legal/privacy"
                      className="text-primary font-normal hover:underline"
                    >
                      {t('privacy_policy_link')}
                    </Link>
                    .
                  </p>
                  <p>{t('termination_you_what_happens')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('termination_you_list_messages')}</li>
                    <li>{t('termination_you_list_images')}</li>
                    <li>{t('termination_you_list_anonymize')}</li>
                    <li>{t('termination_you_list_sessions')}</li>
                  </ul>
                  <p>{t('termination_you_gdpr')}</p>

                  <h3 className="text-lg font-light text-foreground mt-6">
                    {t('termination_effect_title')}
                  </h3>
                  <p>{t('termination_effect_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('changes_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('changes_text')}</p>
                  <ul className="list-disc pl-6 space-y-2">
                    <li>{t('changes_list_post')}</li>
                    <li>{t('changes_list_notify')}</li>
                    <li>{t('changes_list_summary')}</li>
                  </ul>
                  <p>{t('changes_acceptance')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('governing_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('governing_text_1')}</p>
                  <div className="bg-muted/50 rounded-lg p-4 not-prose">
                    <p className="text-sm">
                      <span className="font-normal text-foreground">
                        {t('governing_consumer_title')}
                      </span>{' '}
                      <span className="text-foreground/80">{t('governing_consumer_text')}</span>
                    </p>
                  </div>
                  <p>{t('governing_jurisdiction')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('severability_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>{t('severability_text')}</p>
                </div>
              </section>

              <section className="pb-10 border-b border-border">
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('entire_agreement_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
                  <p>
                    {t.rich('entire_agreement_text', {
                      privacyLink: (chunks) => (
                        <Link
                          href="/legal/privacy"
                          className="text-primary font-normal hover:underline"
                        >
                          {chunks}
                        </Link>
                      ),
                    })}
                  </p>
                </div>
              </section>

              <section>
                <h2 className="text-[22px] font-light tracking-tight text-foreground mb-6">
                  {t('contact_title')}
                </h2>
                <div className="text-foreground/90 leading-relaxed space-y-4">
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
                      {isHr ? 'Web stranica' : 'Website'}:{' '}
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
                <Link href="/legal/privacy" className="text-primary font-normal hover:underline">
                  {t('footer_link_privacy')}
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
