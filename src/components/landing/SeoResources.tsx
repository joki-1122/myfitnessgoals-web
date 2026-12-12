import { getTranslations } from 'next-intl/server';
import {
  ArrowRight,
  BookOpen,
  CalendarCheck,
  Dumbbell,
  TrendingUp,
  Users,
  Wrench,
} from 'lucide-react';
import { Link, Locale } from '@/i18n/routing';
import { getBlogPosts } from '@/data/blog/posts';
import { getSeoToolsIndexPath } from '@/data/tools';
import { seoPages } from '@/data/seo-pages';

type SeoResourcesProps = {
  locale: string;
};

export async function SeoResources({ locale }: SeoResourcesProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.resources' });
  const typedLocale = locale as Locale;
  const latestPost = getBlogPosts(typedLocale)[0];

  if (!latestPost) {
    return null;
  }

  const seoPageBySlug = (id: string) => {
    const page = seoPages.find((p) => p.id === id);
    return page ? page.slugs[typedLocale] : '';
  };

  const cards = [
    {
      title: t('workout_tracker_title'),
      description: t('workout_tracker_description'),
      href: `/${seoPageBySlug('workout-tracker')}`,
      Icon: Dumbbell,
      tint: 'bg-primary/10 text-primary',
    },
    {
      title: t('workout_planner_title'),
      description: t('workout_planner_description'),
      href: `/${seoPageBySlug('workout-planner')}`,
      Icon: CalendarCheck,
      tint: 'bg-teal-accent-container text-teal-accent',
    },
    {
      title: t('trainer_software_title'),
      description: t('trainer_software_description'),
      href: `/${seoPageBySlug('personal-trainer-software')}`,
      Icon: Users,
      tint: 'bg-primary/10 text-primary',
    },
    {
      title: t('client_progress_title'),
      description: t('client_progress_description'),
      href: `/${seoPageBySlug('client-progress-tracking')}`,
      Icon: TrendingUp,
      tint: 'bg-success/10 text-success',
    },
    {
      title: t('tools_title'),
      description: t('tools_description'),
      href: getSeoToolsIndexPath(typedLocale).replace(`/${locale}`, ''),
      Icon: Wrench,
      tint: 'bg-teal-accent-container text-teal-accent',
    },
    {
      title: latestPost.content.title,
      description: latestPost.content.excerpt,
      href: `/blog/${latestPost.slug}`,
      Icon: BookOpen,
      tint: 'bg-info/10 text-info',
    },
  ];

  return (
    <section className="bg-background py-20" aria-labelledby="seo-resources-heading">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-normal text-primary">
            {t('eyebrow')}
          </span>
          <h2
            id="seo-resources-heading"
            className="mt-5 font-display text-3xl leading-tight text-foreground md:text-4xl"
          >
            {t('title')}
          </h2>
          <p className="mt-4 text-base font-light leading-7 text-muted-foreground md:text-lg">
            {t('subtitle')}
          </p>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => {
            const { Icon } = card;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group flex h-full flex-col rounded-lg border border-border bg-card p-6 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card"
              >
                <span
                  className={`mb-5 inline-flex h-10 w-10 items-center justify-center rounded-lg ${card.tint}`}
                  aria-hidden="true"
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="text-lg font-medium leading-snug text-foreground">{card.title}</h3>
                <p className="mt-2 text-sm font-light leading-6 text-muted-foreground">
                  {card.description}
                </p>
                <span className="mt-auto inline-flex items-center gap-2 pt-5 text-sm font-medium text-primary">
                  {t('read_more')}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
