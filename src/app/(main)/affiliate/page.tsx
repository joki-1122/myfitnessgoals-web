'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  acceptAffiliateInvitation,
  getAffiliateSummary,
  rejectAffiliateInvitation,
} from '@/lib/services';
import type { AffiliateSummary } from '@/lib/services';
import { CheckCircle2, Copy, Handshake, Loader2, XCircle } from 'lucide-react';

function formatPercentage(value: number) {
  return `${value.toFixed(2)}%`;
}

export default function AffiliatePage() {
  const t = useTranslations('Affiliate');
  const locale = useLocale();
  const [summary, setSummary] = useState<AffiliateSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const response = await getAffiliateSummary(locale);
      setSummary(response.data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [locale]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);

  const handleAccept = async () => {
    setSaving(true);
    setError(false);
    try {
      const response = await acceptAffiliateInvitation(locale);
      setSummary(response.data);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const handleReject = async () => {
    setSaving(true);
    setError(false);
    try {
      const response = await rejectAffiliateInvitation(locale);
      setSummary(response.data);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!summary?.referral_code) return;
    await navigator.clipboard.writeText(summary.referral_code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 pt-2 pb-6 lg:px-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary">
          <Handshake className="h-5 w-5 text-muted-foreground" />
        </div>
        <div>
          <h1 className="text-[20px] font-medium tracking-tight leading-tight">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('description')}</p>
        </div>
      </div>

      {error && (
        <Card className="mb-4 border-destructive/40">
          <CardContent className="py-4 text-sm text-destructive">{t('error')}</CardContent>
        </Card>
      )}

      {!summary?.is_enrolled ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('not_invited_title')}</CardTitle>
            <CardDescription>{t('not_invited_description')}</CardDescription>
          </CardHeader>
        </Card>
      ) : summary.status === 'active' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>{t('active_title')}</CardTitle>
                <Badge className="bg-success">{t('active_badge')}</Badge>
              </div>
              <CardDescription>{t('active_description')}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-border/60 bg-secondary/30 p-4">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground/70 mb-2">
                  {t('commission_label')}
                </p>
                <p className="text-[22px] font-normal tracking-tight tabular-nums">
                  {t('commission_value', {
                    percentage: formatPercentage(summary.commission_percentage),
                  })}
                </p>
                <p className="text-muted-foreground mt-1 text-sm">{t('commission_note')}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-secondary/30 p-4">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground/70 mb-2">
                  {t('referral_code_label')}
                </p>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <code className="text-[22px] font-normal tracking-tight tabular-nums">
                    {summary.referral_code}
                  </code>
                  <Button variant="outline" className="rounded-full" onClick={handleCopy}>
                    <Copy className="mr-2 h-4 w-4" />
                    {copied ? t('copied') : t('copy_code')}
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{t('trial_note')}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('stats_title')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('trial_count')}</span>
                <span className="font-normal tabular-nums">{summary.trial_count}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('converted_count')}</span>
                <span className="font-normal tabular-nums">{summary.converted_count}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('expired_count')}</span>
                <span className="font-normal tabular-nums">{summary.expired_count}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : summary.status === 'rejected' ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('rejected_title')}</CardTitle>
            <CardDescription>{t('rejected_description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border/60 bg-secondary/30 p-4 text-sm">
              <p className="font-normal">
                {t('commission_value', {
                  percentage: formatPercentage(summary.commission_percentage),
                })}
              </p>
              <p className="text-muted-foreground mt-1">{t('rejected_note')}</p>
            </div>
            <div className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-border/60 bg-secondary/30 p-4 text-sm leading-6">
              {summary.contract_terms}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t('pending_title')}</CardTitle>
            <CardDescription>{t('pending_description')}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border/60 bg-secondary/30 p-4 text-sm">
              <p className="font-normal">
                {t('commission_value', {
                  percentage: formatPercentage(summary.commission_percentage),
                })}
              </p>
              <p className="text-muted-foreground mt-1">{t('commission_note')}</p>
            </div>
            <div className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-xl border border-border/60 bg-secondary/30 p-4 text-sm leading-6">
              {summary.contract_terms}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button className="rounded-full" onClick={handleAccept} disabled={saving}>
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                )}
                {t('accept_contract')}
              </Button>
              <Button
                variant="outline"
                className="rounded-full"
                onClick={handleReject}
                disabled={saving}
              >
                {saving ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <XCircle className="mr-2 h-4 w-4" />
                )}
                {t('reject_contract')}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
