'use client';

import Script from 'next/script';

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? '';

export function isAnalyticsEnabled() {
  return GA_MEASUREMENT_ID.length > 0;
}

export function trackPageView(path: string) {
  if (typeof window === 'undefined' || !window.gtag || !isAnalyticsEnabled()) {
    return;
  }

  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: window.location.href,
    page_title: document.title,
  });
}

export type AnalyticsEventName =
  | 'contact_cta_click'
  | 'email_click'
  | 'contact_form_submit_success'
  | 'app_store_click';

type AnalyticsParams = Record<string, string | number | boolean | undefined>;

export function trackEvent(name: AnalyticsEventName, params?: AnalyticsParams) {
  if (typeof window === 'undefined' || !window.gtag || !isAnalyticsEnabled()) {
    return;
  }

  window.gtag('event', name, params ?? {});
}

export function GoogleAnalytics() {
  if (!GA_MEASUREMENT_ID) {
    return null;
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          window.gtag = window.gtag || gtag;
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}', {
            anonymize_ip: true,
            send_page_view: true
          });
        `}
      </Script>
    </>
  );
}
