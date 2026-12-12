import { setRequestLocale } from 'next-intl/server';
import JoinInviteContent from './_components/join-invite-content';

type Props = {
  params: Promise<{ locale: string; code: string }>;
};

// Landing page for a trainer's invite link (#356): /join/<code>
export default async function JoinInvitePage({ params }: Props) {
  const { locale, code } = await params;
  setRequestLocale(locale);

  return <JoinInviteContent code={decodeURIComponent(code)} />;
}
