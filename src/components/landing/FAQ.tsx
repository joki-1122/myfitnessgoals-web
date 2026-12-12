import { getTranslations } from 'next-intl/server';
import { Container } from './Container';
import { Section } from './Section';
import { SectionTitle } from './SectionTitle';
import { FAQClient } from './FAQClient';

interface FAQProps {
  locale: string;
  showTitle?: boolean;
}

export async function FAQ({ locale, showTitle = true }: FAQProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.faq' });

  return (
    <Section id="faq" className="bg-card dark:bg-background">
      <Container>
        {showTitle && <SectionTitle title={t('title')} subtitle={t('subtitle')} />}
        <FAQClient
          items={[
            { question: t('q1'), answer: t('a1') },
            { question: t('q2'), answer: t('a2') },
            { question: t('q3'), answer: t('a3') },
            { question: t('q4'), answer: t('a4') },
            { question: t('q5'), answer: t('a5') },
            { question: t('q6'), answer: t('a6') },
          ]}
        />
      </Container>
    </Section>
  );
}
