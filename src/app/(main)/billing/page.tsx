'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { CreditCard, AlertTriangle, CheckCircle2, Loader2, LogOut } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  createSubscriptionCheckout,
  getSubscriptionPlans,
  getSubscriptionStatus,
  type SubscriptionPlan,
  type SubscriptionStatus,
} from '@/lib/services';
import { clearAuthStorage } from '@/lib/auth-utils';
import { getAccountType } from '@/lib/account-utils';
import { getErrorMessage } from '@/lib/errorHandler';
import { useProfile } from '@/context/profile-context';

function formatAmount(amount: number, currency: string) {
  const major = amount / 100;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency.toUpperCase(),
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  }).format(major);
}

function formatDate(iso?: string) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString();
}

export default function BillingPage() {
  const t = useTranslations('Billing');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasFreeAccess, profileLoaded } = useProfile();
  // Guards against re-running the post-checkout handler if the effect fires twice
  // (React StrictMode in dev) before we strip the query string from the URL.
  const checkoutHandledRef = useRef(false);

  // Block athletes and free-access trainers from ever touching this page
  // (including the subscription API calls below). ProtectedRoute also gates
  // athletes via TRAINER_ONLY_PATTERNS, but this is a defense-in-depth check
  // that prevents the subscription endpoints from being called at all.
  const blocked =
    (typeof window !== 'undefined' && getAccountType() === 'athlete') ||
    (profileLoaded && hasFreeAccess);

  const [status, setStatus] = useState<SubscriptionStatus | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [checkoutPlan, setCheckoutPlan] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [statusRes, plansRes] = await Promise.all([
        getSubscriptionStatus(locale),
        getSubscriptionPlans(locale),
      ]);
      setStatus(statusRes.data);
      setPlans(plansRes.data.filter((p) => p.name !== 'free'));
    } catch (err) {
      setError(getErrorMessage(err, t('load_error')));
    } finally {
      setLoading(false);
    }
  }, [locale, t]);

  useEffect(() => {
    if (blocked) return;
    load();
  }, [blocked, load]);

  // Post-checkout redirect handler. Stripe sends users to
  //   /billing?checkout=success&session_id=cs_...   on payment
  //   /billing?checkout=cancelled                  on abort
  // The webhook is the source of truth for entitlement — this effect only
  // refreshes UI and polls until the webhook-updated status flips to active.
  useEffect(() => {
    if (blocked) return;
    if (checkoutHandledRef.current) return;
    const checkout = searchParams.get('checkout');
    if (!checkout) return;
    checkoutHandledRef.current = true;

    // Strip the query so a refresh doesn't re-trigger this handler.
    router.replace('/billing');

    if (checkout === 'cancelled') {
      toast.info(t('payment_cancelled'));
      return;
    }

    if (checkout !== 'success') return;

    let cancelled = false;
    const maxAttempts = 10; // ~10s total
    const pollUntilActive = async (attempt: number) => {
      if (cancelled) return;
      try {
        const { data } = await getSubscriptionStatus(locale);
        if (cancelled) return;
        setStatus(data);
        if (data?.is_active) {
          toast.success(t('subscription_activated'));
          return;
        }
      } catch {
        // Swallow — the webhook may not have arrived yet; keep polling.
      }
      if (attempt >= maxAttempts) {
        toast.info(t('payment_still_processing'));
        return;
      }
      setTimeout(() => pollUntilActive(attempt + 1), 1000);
    };

    toast.message(t('payment_processing'));
    pollUntilActive(1);

    return () => {
      cancelled = true;
    };
  }, [blocked, searchParams, router, locale, t]);

  // Redirect users who must never see subscription UI.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (getAccountType() === 'athlete') {
      router.replace('/client/home');
      return;
    }
    if (profileLoaded && hasFreeAccess) {
      router.replace('/home');
    }
  }, [profileLoaded, hasFreeAccess, router]);

  if (blocked) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const handleSubscribe = async (planName: string) => {
    setCheckoutPlan(planName);
    setError(null);
    try {
      const { data } = await createSubscriptionCheckout(planName, locale);
      window.location.href = data.checkout_url;
    } catch (err) {
      setError(getErrorMessage(err, t('checkout_error')));
      setCheckoutPlan(null);
    }
  };

  const handleLogout = () => {
    clearAuthStorage();
    router.push('/login');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const needsPayment = status && !status.is_active && !status.has_free_access;
  const periodEnd = formatDate(status?.current_period_end);
  const trialEnd = formatDate(status?.trial_ends_at);

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-secondary">
              <CreditCard className="w-5 h-5 text-muted-foreground" />
            </div>
            <h1 className="text-2xl font-medium tracking-tight">{t('title')}</h1>
          </div>
          <p className="text-sm text-muted-foreground ml-[44px] max-w-2xl">{t('description')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout} className="rounded-full">
          <LogOut className="w-4 h-4 mr-2" />
          {t('log_out')}
        </Button>
      </div>

      {needsPayment && (
        <Card className="mb-6 border-warning/40 bg-warning/5">
          <CardHeader className="flex-row items-start gap-3 space-y-0">
            <AlertTriangle className="w-5 h-5 text-warning mt-0.5" />
            <div>
              <CardTitle className="text-base">{t('action_required_title')}</CardTitle>
              <CardDescription>{t('action_required_description')}</CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {status && !needsPayment && (
        <Card className="mb-6 border-success/40 bg-success/5">
          <CardHeader className="flex-row items-start gap-3 space-y-0">
            <CheckCircle2 className="w-5 h-5 text-success mt-0.5" />
            <div className="space-y-1">
              <CardTitle className="text-base">{t('active_title')}</CardTitle>
              <CardDescription>
                {status.has_free_access
                  ? t('free_access')
                  : status.is_trial && trialEnd
                    ? t('trial_until', { date: trialEnd })
                    : periodEnd
                      ? t('renews_on', { date: periodEnd })
                      : t('plan_active', { plan: status.plan })}
              </CardDescription>
            </div>
          </CardHeader>
        </Card>
      )}

      {error && (
        <div className="mb-6 rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => {
          const isCurrent = status?.is_active && status.plan === plan.name;
          return (
            <Card key={plan.name} className={isCurrent ? 'border-primary/50' : ''}>
              <CardHeader>
                <CardTitle className="capitalize">{plan.name}</CardTitle>
                <CardDescription>{t('client_limit', { count: plan.client_limit })}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-semibold">
                    {formatAmount(plan.amount, plan.currency)}
                  </span>
                  <span className="text-sm text-muted-foreground">/ {plan.interval}</span>
                </div>
                <Button
                  className="w-full rounded-full"
                  onClick={() => handleSubscribe(plan.name)}
                  disabled={checkoutPlan !== null || isCurrent}
                >
                  {checkoutPlan === plan.name ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isCurrent ? (
                    t('current_plan')
                  ) : (
                    t('subscribe_to', { plan: plan.name })
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {plans.length === 0 && <p className="text-sm text-muted-foreground">{t('no_plans')}</p>}
    </div>
  );
}
