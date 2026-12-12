import { getTranslations } from 'next-intl/server';
import {
  BarChart3,
  BookOpen,
  Flag,
  Goal,
  Layers3,
  ListChecks,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { Container } from '../Container';
import { Section } from '../Section';
import { SectionTitle } from '../SectionTitle';
import { BenefitSection } from './BenefitSection';
import { Benefit } from '@/types/landing';

interface BenefitsProps {
  locale: string;
}

export async function Benefits({ locale }: BenefitsProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.benefits' });

  const benefits: Benefit[] = [
    {
      eyebrow: t('eyebrow_athletes'),
      title: t('mobile_app_title'),
      description: t('mobile_app_description'),
      imageSrc: '/images/mobile-app-routine.png',
      imageAlt: t('mobile_app_image_alt'),
      bullets: [
        {
          icon: <BookOpen className="h-5 w-5" />,
          title: t('exercise_library_title'),
          description: t('exercise_library_description'),
        },
        {
          icon: <ListChecks className="h-5 w-5" />,
          title: t('personalized_routines_title'),
          description: t('personalized_routines_description'),
        },
        {
          icon: <TrendingUp className="h-5 w-5" />,
          title: t('progress_tracking_title'),
          description: t('progress_tracking_description'),
        },
      ],
    },
    {
      eyebrow: t('eyebrow_trainers'),
      title: t('web_platform_title'),
      description: t('web_platform_description'),
      imageSrc: '/images/mobile-app-analytics.png',
      imageAlt: t('web_platform_image_alt'),
      bullets: [
        {
          icon: <Users className="h-5 w-5" />,
          title: t('client_management_title'),
          description: t('client_management_description'),
        },
        {
          icon: <Layers3 className="h-5 w-5" />,
          title: t('routine_builder_title'),
          description: t('routine_builder_description'),
        },
        {
          icon: <BarChart3 className="h-5 w-5" />,
          title: t('performance_analytics_title'),
          description: t('performance_analytics_description'),
        },
      ],
    },
    {
      eyebrow: t('eyebrow_together'),
      title: t('achieve_goals_title'),
      description: t('achieve_goals_description'),
      imageSrc: '/images/mobile-app-contract.png',
      imageAlt: t('goals_image_alt'),
      bullets: [
        {
          icon: <Goal className="h-5 w-5" />,
          title: t('goal_setting_title'),
          description: t('goal_setting_description'),
        },
        {
          icon: <Flag className="h-5 w-5" />,
          title: t('milestone_tracking_title'),
          description: t('milestone_tracking_description'),
        },
        {
          icon: <Zap className="h-5 w-5" />,
          title: t('real_time_sync_title'),
          description: t('real_time_sync_description'),
        },
      ],
    },
  ];

  return (
    <Section id="features" className="bg-background pt-10 md:pt-14">
      <Container>
        <SectionTitle title={t('title')} subtitle={t('subtitle')} />
        <div className="space-y-20 md:space-y-24">
          {benefits.map((benefit, index) => (
            <BenefitSection key={index} benefit={benefit} reverse={index % 2 !== 0} />
          ))}
        </div>
      </Container>
    </Section>
  );
}
