import { setRequestLocale } from 'next-intl/server';
import ConfirmEmailContent from './_components/confirm-email-content';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function ConfirmEmailPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <ConfirmEmailContent />;
}
