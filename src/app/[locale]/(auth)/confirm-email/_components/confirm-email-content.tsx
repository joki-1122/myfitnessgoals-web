'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { useMobilePlatform } from '@/hooks/use-mobile-platform';
import { siteDetails } from '@/data/landing/siteDetails';
import { localePrefix } from '@/lib/locale-path';
import { ConfirmEmailMobileSuccess } from './confirm-email-mobile-success';

type Status = 'loading' | 'success' | 'already_confirmed' | 'error';

export default function ConfirmEmailContent() {
  const t = useTranslations('ConfirmEmail');
  const locale = useLocale();

  return (
    <Suspense fallback={<LoadingState t={t} />}>
      <ConfirmEmailContentInner t={t} locale={locale} />
    </Suspense>
  );
}

function ConfirmEmailContentInner({ t, locale }: { t: TranslationFn; locale: string }) {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  // Links sent before #355 carried the account id; they no longer work.
  const isOutdatedLink = !token && !!searchParams.get('accountId');
  const { isMobile, platform } = useMobilePlatform();

  const [status, setStatus] = useState<Status>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    if (!token) {
      setErrorMessage(isOutdatedLink ? t('ErrorOutdatedLink') : t('ErrorNoAccount'));
      setStatus('error');
      return;
    }
    confirmEmail(token);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function confirmEmail(confirmToken: string, retry = false) {
    if (retry) {
      setIsRetrying(true);
    } else {
      setStatus('loading');
    }
    setErrorMessage(null);

    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL;
      const fetchUrl = apiUrl
        ? `${apiUrl}/api/v1/accounts/confirm-email`
        : `/api/v1/accounts/confirm-email`;

      const response = await fetch(fetchUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept-Language': locale },
        body: JSON.stringify({ token: confirmToken }),
      });

      if (response.ok) {
        const data = (await response.json().catch(() => null)) as {
          already_confirmed?: boolean;
        } | null;
        setStatus(data?.already_confirmed ? 'already_confirmed' : 'success');
        return;
      }

      // The backend returns a localized message in `detail` (expired / invalid link).
      const errorData = (await response.json().catch(() => null)) as {
        detail?: string;
        message?: string;
      } | null;

      setErrorMessage(errorData?.detail || errorData?.message || t('ErrorSubtitle'));
      setStatus('error');
    } catch {
      setErrorMessage(t('ErrorSubtitle'));
      setStatus('error');
    } finally {
      setIsRetrying(false);
    }
  }

  const handleRetry = () => {
    if (token) {
      confirmEmail(token, true);
    }
  };

  if (status === 'loading') return <LoadingState t={t} />;
  if (status === 'success') {
    if (isMobile && platform) return <ConfirmEmailMobileSuccess t={t} platform={platform} />;
    return <SuccessState t={t} locale={locale} />;
  }
  if (status === 'already_confirmed') {
    if (isMobile && platform) return <ConfirmEmailMobileSuccess t={t} platform={platform} />;
    return <AlreadyConfirmedState t={t} locale={locale} />;
  }
  return (
    <ErrorState
      t={t}
      errorMessage={errorMessage}
      onRetry={token ? handleRetry : undefined}
      isRetrying={isRetrying}
    />
  );
}

type TranslationFn = ReturnType<typeof useTranslations<'ConfirmEmail'>>;

const LoadingSpinner = () => (
  <svg
    className="animate-spin h-5 w-5"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

const ArrowRightIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

const AppleIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z" />
  </svg>
);

const PlayIcon = () => (
  <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
    <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.53,12.9 20.18,13.18L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
  </svg>
);

function LoadingState({ t }: { t: TranslationFn }) {
  return (
    <div className="space-y-8 text-center">
      <div className="mx-auto w-16 h-16 flex items-center justify-center rounded-full bg-primary/10">
        <LoadingSpinner />
      </div>
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">{t('Loading')}</h2>
        <p className="text-muted-foreground">{t('LoadingSubtitle')}</p>
      </div>
    </div>
  );
}

function SuccessState({ t, locale }: { t: TranslationFn; locale: string }) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">
          {t('EmailConfirmedTitle')}
        </h2>
        <p className="text-muted-foreground">{t('EmailConfirmedSubtitle')}</p>
      </div>

      <div className="p-4 rounded-xl bg-success/10 border border-success/20 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-success/15 flex items-center justify-center shrink-0">
          <svg
            className="w-5 h-5 text-success"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="text-sm text-success font-light">{t('EmailConfirmedBannerText')}</p>
      </div>

      <a
        href={`${localePrefix(locale)}/login`}
        className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300"
      >
        {t('ContinueToLogin')}
        <ArrowRightIcon />
      </a>

      <div className="p-4 rounded-xl bg-muted/50 border border-border/50 space-y-4">
        <div>
          <p className="text-sm font-light text-foreground">{t('DownloadAppTitle')}</p>
          <p className="text-sm text-muted-foreground mt-1">{t('DownloadAppSubtitle')}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={siteDetails.appStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-full border border-primary bg-background hover:bg-accent text-foreground font-normal transition-colors"
          >
            <AppleIcon />
            App Store
          </a>
          <a
            href={siteDetails.playStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-full border border-primary bg-background hover:bg-accent text-foreground font-normal transition-colors"
          >
            <PlayIcon />
            Google Play
          </a>
        </div>
      </div>
    </div>
  );
}

function AlreadyConfirmedState({ t, locale }: { t: TranslationFn; locale: string }) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">
          {t('AlreadyConfirmedTitle')}
        </h2>
        <p className="text-muted-foreground">{t('AlreadyConfirmedSubtitle')}</p>
      </div>

      <div className="p-4 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20 flex items-start gap-3">
        <svg
          className="w-5 h-5 text-primary mt-0.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
        <p className="text-sm text-foreground">{t('AlreadyConfirmedHint')}</p>
      </div>

      <a
        href={`${localePrefix(locale)}/login`}
        className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300"
      >
        {t('ContinueToLogin')}
        <ArrowRightIcon />
      </a>

      <div className="p-4 rounded-xl bg-muted/50 border border-border/50 space-y-4">
        <div>
          <p className="text-sm font-light text-foreground">{t('DownloadAppTitle')}</p>
          <p className="text-sm text-muted-foreground mt-1">{t('DownloadAppSubtitle')}</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={siteDetails.appStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-full border border-primary bg-background hover:bg-accent text-foreground font-normal transition-colors"
          >
            <AppleIcon />
            App Store
          </a>
          <a
            href={siteDetails.playStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-full border border-primary bg-background hover:bg-accent text-foreground font-normal transition-colors"
          >
            <PlayIcon />
            Google Play
          </a>
        </div>
      </div>
    </div>
  );
}

function ErrorState({
  t,
  errorMessage,
  onRetry,
  isRetrying,
}: {
  t: TranslationFn;
  errorMessage: string | null;
  onRetry?: () => void;
  isRetrying: boolean;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">{t('ErrorTitle')}</h2>
        <p className="text-muted-foreground">{errorMessage || t('ErrorSubtitle')}</p>
      </div>

      <div className="p-4 rounded-xl bg-error/10 border border-error/20">
        <p className="text-error text-sm font-normal">{errorMessage || t('ErrorSubtitle')}</p>
      </div>

      <div className="space-y-3">
        {onRetry && (
          <button
            onClick={onRetry}
            disabled={isRetrying}
            className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300 disabled:opacity-70"
          >
            {isRetrying ? (
              <>
                <LoadingSpinner />
                {t('LoadingSubtitle')}
              </>
            ) : (
              t('ErrorRetry')
            )}
          </button>
        )}
        <p className="text-xs text-muted-foreground text-center">{t('ErrorContact')}</p>
      </div>
    </div>
  );
}
