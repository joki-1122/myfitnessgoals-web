'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Loader2, UserPlus, Smartphone, AlertCircle } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { Button } from '@/components/ui/button';
import { siteDetails } from '@/data/landing/siteDetails';
import { isPhoneLoginBlocked } from '@/lib/auth-session';
import { getErrorMessage } from '@/lib/errorHandler';
import { savePendingInvite } from '@/lib/pending-invite';
import { joinInvite, lookupInvite, type InviteInfo } from '@/lib/services';

type Viewer = 'guest' | 'athlete' | 'trainer';

function currentViewer(): Viewer {
  try {
    if (!localStorage.getItem('accessToken')) return 'guest';
    return localStorage.getItem('accountType') === 'athlete' ? 'athlete' : 'trainer';
  } catch {
    return 'guest';
  }
}

export default function JoinInviteContent({ code }: { code: string }) {
  const t = useTranslations('Invite');
  const locale = useLocale();
  const router = useRouter();
  const [invite, setInvite] = useState<InviteInfo | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'invalid'>('loading');
  const [viewer, setViewer] = useState<Viewer>('guest');
  const [isPhone, setIsPhone] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  // Auth pages have no toast area, so join errors are shown inline.
  const [joinError, setJoinError] = useState<string | null>(null);

  useEffect(() => {
    setViewer(currentViewer());
    setIsPhone(isPhoneLoginBlocked());
    let cancelled = false;
    lookupInvite(code, locale)
      .then((res) => {
        if (cancelled) return;
        setInvite(res.data);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [code, locale]);

  const handleJoin = async () => {
    if (!invite) return;
    setIsJoining(true);
    setJoinError(null);
    try {
      await joinInvite(invite.code, locale);
      // The contracts page shows the trainer's offer to accept.
      router.push('/contract');
    } catch (error) {
      setJoinError(getErrorMessage(error, t('join_failed')));
      setIsJoining(false);
    }
  };

  if (status === 'loading') {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (status === 'invalid' || !invite) {
    return (
      <div className="space-y-6 text-center">
        <AlertCircle className="mx-auto h-12 w-12 text-warning" />
        <div className="space-y-2">
          <h1 className="text-2xl font-light tracking-tight text-foreground">
            {t('invalid_title')}
          </h1>
          <p className="text-muted-foreground">{t('invalid_description')}</p>
        </div>
        <Button asChild className="w-full h-12 rounded-full">
          <Link href="/register">{t('register_without_code')}</Link>
        </Button>
      </div>
    );
  }

  const trainerName = `${invite.first_name} ${invite.last_name}`.trim();

  return (
    <div className="space-y-6">
      <div className="space-y-3 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <UserPlus className="h-7 w-7 text-primary" />
        </div>
        <h1 className="text-2xl md:text-3xl font-light tracking-tight text-foreground">
          {t('title', { name: trainerName })}
        </h1>
        <p className="text-muted-foreground">
          {invite.contract_months === 0
            ? t('description_ongoing', { name: invite.first_name })
            : t('description', { name: invite.first_name, months: invite.contract_months })}
        </p>
        {invite.portfolio_slug && (
          <Link
            href={`/trainers/${invite.portfolio_slug}`}
            className="inline-block text-sm text-primary hover:underline"
          >
            {t('view_profile')}
          </Link>
        )}
      </div>

      <div className="rounded-xl border border-border bg-muted/50 p-4 text-center">
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{t('your_code')}</p>
        <p className="mt-1 font-mono text-2xl tracking-[0.3em] text-foreground">{invite.code}</p>
      </div>

      {viewer === 'athlete' && (
        <div className="space-y-3">
          <Button className="w-full h-12 rounded-full" onClick={handleJoin} disabled={isJoining}>
            {isJoining && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {t('join_button', { name: invite.first_name })}
          </Button>
          {joinError && (
            <div role="alert" className="p-4 rounded-xl bg-error/10 border border-error/20">
              <p className="text-error text-sm font-light">{joinError}</p>
            </div>
          )}
        </div>
      )}

      {viewer === 'trainer' && (
        <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
          {t('trainer_cannot_join')}
        </p>
      )}

      {viewer === 'guest' && isPhone && (
        <div className="space-y-3">
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Smartphone className="h-4 w-4 mt-0.5 shrink-0" />
            {t('phone_instructions')}
          </p>
          <Button asChild className="w-full h-12 rounded-full">
            <a href={`${siteDetails.deepLinkScheme}join/${invite.code}`}>{t('open_app')}</a>
          </Button>
          <div className="grid grid-cols-2 gap-2">
            <Button asChild variant="outline" className="h-11 rounded-full">
              <a href={siteDetails.appStoreUrl} target="_blank" rel="noopener noreferrer">
                App Store
              </a>
            </Button>
            <Button asChild variant="outline" className="h-11 rounded-full">
              <a href={siteDetails.playStoreUrl} target="_blank" rel="noopener noreferrer">
                Google Play
              </a>
            </Button>
          </div>
        </div>
      )}

      {viewer === 'guest' && !isPhone && (
        <div className="space-y-3">
          <Button asChild className="w-full h-12 rounded-full">
            <Link href={`/register?invite=${encodeURIComponent(invite.code)}`}>
              {t('create_account')}
            </Link>
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            {t('have_account')}{' '}
            <Link
              href="/login"
              onClick={() => savePendingInvite(invite.code)}
              className="text-primary hover:underline"
            >
              {t('log_in')}
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
