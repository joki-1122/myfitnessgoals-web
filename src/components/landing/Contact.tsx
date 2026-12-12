import { getTranslations } from 'next-intl/server';
import { Container } from './Container';
import { Section } from './Section';
import { SectionTitle } from './SectionTitle';
import { ContactFormClient } from './ContactFormClient';

interface ContactProps {
  locale: string;
}

export async function Contact({ locale }: ContactProps) {
  const t = await getTranslations({ locale, namespace: 'Landing.contact' });

  return (
    <Section id="contact" className="bg-background">
      <Container>
        <SectionTitle title={t('title')} subtitle={t('subtitle')} />
        <ContactFormClient
          messages={{
            nameLabel: t('name_label'),
            namePlaceholder: t('name_placeholder'),
            emailLabel: t('email_label'),
            emailPlaceholder: t('email_placeholder'),
            subjectLabel: t('subject_label'),
            subjectPlaceholder: t('subject_placeholder'),
            subjectGeneral: t('subject_general'),
            subjectPartnership: t('subject_partnership'),
            subjectTrainer: t('subject_trainer'),
            subjectFeedback: t('subject_feedback'),
            subjectOther: t('subject_other'),
            messageLabel: t('message_label'),
            messagePlaceholder: t('message_placeholder'),
            submit: t('submit'),
            sending: t('sending'),
            successTitle: t('success_title'),
            successMessage: t('success_message'),
            sendAnother: t('send_another'),
            errorFallback: t('error_fallback'),
            errorDefault: t('error_default'),
          }}
        />
      </Container>
    </Section>
  );
}
