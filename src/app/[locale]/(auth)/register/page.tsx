import { setRequestLocale } from 'next-intl/server';
import RegisterForm from './_components/register-form';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Register({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <RegisterForm />;
}
