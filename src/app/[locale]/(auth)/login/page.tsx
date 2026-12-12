import { setRequestLocale } from 'next-intl/server';
import LoginForm from './_components/login-form';

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function Login({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <LoginForm />;
}
