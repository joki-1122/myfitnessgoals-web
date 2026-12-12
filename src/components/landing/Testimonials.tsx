import { getTranslations } from 'next-intl/server';
import { ArrowRight, Quote, Star } from 'lucide-react';
import { Container } from './Container';
import { Section } from './Section';
import { SectionTitle } from './SectionTitle';
import { siteDetails } from '@/data/landing/siteDetails';

interface TestimonialsProps {
  locale: string;
}

// EN page shows the three English-language reviews. HR page shows all six —
// the three English reviews translated into Croatian first, then the three
// original Croatian reviews. Order is chronological (newest first) within
// each language group, matching how they appear on the App Store.
const REVIEW_KEYS_BY_LOCALE: Record<string, string[]> = {
  en: ['jack', 'fantastic', 'ivka'],
  hr: ['jack', 'fantastic', 'ivka', 'cvita', 'nefertiti', 'kraljevic'],
};

export async function Testimonials({ locale }: TestimonialsProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.testimonials' });
  const reviewKeys = REVIEW_KEYS_BY_LOCALE[locale] ?? REVIEW_KEYS_BY_LOCALE.en;

  const reviews = reviewKeys.map((key) => ({
    key,
    name: t(`${key}_name`),
    title: t(`${key}_title`),
    message: t(`${key}_message`),
  }));

  return (
    <Section
      id="testimonials"
      className="bg-card dark:bg-background"
      aria-labelledby="testimonials-heading"
    >
      <Container>
        <div className="mb-10 text-center md:mb-14">
          <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-normal text-primary">
            {t('eyebrow')}
          </span>
          <div className="mt-5">
            <SectionTitle title={t('title')} subtitle={t('subtitle')} />
          </div>
        </div>

        <ul
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          role="list"
          aria-label={t('list_aria')}
        >
          {reviews.map((review) => (
            <li
              key={review.key}
              className="group relative flex h-full flex-col rounded-lg border border-border bg-card p-6 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card dark:bg-card/40"
              aria-label={t('item_aria', { name: review.name })}
            >
              <Quote
                className="absolute right-5 top-5 h-6 w-6 text-primary/15"
                aria-hidden="true"
              />
              <div
                className="mb-4 inline-flex items-center gap-0.5 text-primary"
                aria-label={t('rating_aria')}
              >
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className="h-4 w-4 fill-current"
                    strokeWidth={0}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <h3 className="text-base font-medium leading-snug text-foreground">{review.title}</h3>
              <p className="mt-3 text-sm font-light leading-6 text-muted-foreground">
                “{review.message}”
              </p>
              <div className="mt-auto flex items-center justify-between border-t border-border/60 pt-4 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{review.name}</span>
                <span className="inline-flex items-center gap-1.5">
                  {t('source_app_store')} · {t('review_date_format')}
                </span>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-10 text-center">
          <a
            href={siteDetails.appStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
          >
            {t('see_all_reviews')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </Container>
    </Section>
  );
}
