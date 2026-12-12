import { getTranslations } from 'next-intl/server';
import { CircleDollarSign, Monitor, ShieldCheck, Smartphone } from 'lucide-react';
import { Container } from './Container';

interface StatsProps {
  locale: string;
}

export async function Stats({ locale }: StatsProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.stats' });

  const stats = [
    {
      value: t('ios_android'),
      label: t('mobile_app'),
      accent: 'bg-primary/10 text-primary',
      icon: <Smartphone className="h-5 w-5" />,
    },
    {
      value: t('web_platform'),
      label: t('for_trainers'),
      accent: 'bg-teal-accent-container text-teal-accent',
      icon: <Monitor className="h-5 w-5" />,
    },
    {
      value: t('free'),
      label: t('for_athletes'),
      accent: 'bg-success/10 text-success',
      icon: <CircleDollarSign className="h-5 w-5" />,
    },
    {
      value: t('secure'),
      label: t('data_protection'),
      accent: 'bg-info/10 text-info',
      icon: <ShieldCheck className="h-5 w-5" />,
    },
  ];

  return (
    <section className="bg-card py-8 dark:bg-background" aria-label={t('section_aria')}>
      <Container>
        <ul
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          role="list"
          aria-label={t('list_aria')}
        >
          {stats.map((stat, index) => (
            <li
              key={index}
              className="group relative min-w-0 rounded-lg border border-border bg-card p-5 shadow-subtle transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-card"
            >
              <div className={`mb-4 inline-flex rounded-lg p-3 ${stat.accent}`} aria-hidden="true">
                {stat.icon}
              </div>
              <div className="mb-1 break-words text-lg font-medium text-foreground md:text-xl">
                {stat.value}
              </div>
              <div className="text-sm font-normal text-muted-foreground">{stat.label}</div>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
