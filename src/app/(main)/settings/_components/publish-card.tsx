'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, CheckCircle2, Circle, Copy, ExternalLink, Globe, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { setPortfolioPublished } from '@/lib/services';
import { getToastErrorMessage } from '@/lib/errorHandler';
import type { TrainerProfile } from '@/models/portfolio';
import type { PortfolioCompletionStatus } from './portfolio-form';

interface PublishCardProps {
  profile: TrainerProfile | null;
  status: PortfolioCompletionStatus | null;
  onChanged: (next: TrainerProfile) => void;
}

/** What the backend requires before publishing (ValidateForPublish in trainer_profile.go). */
const REQUIREMENTS = [
  {
    key: 'req_bio',
    anchor: 'portfolio-bio',
    done: (s: PortfolioCompletionStatus) => !!s.bio.trim(),
  },
  {
    key: 'req_profile_photo',
    anchor: 'portfolio-profile-photo',
    done: (s: PortfolioCompletionStatus) => s.profilePhoto,
  },
  {
    key: 'req_tags',
    anchor: 'portfolio-tags',
    done: (s: PortfolioCompletionStatus) => s.tagCount > 0,
  },
] as const;

function scrollToSection(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function PublishCard({ profile, status, onChanged }: PublishCardProps) {
  const t = useTranslations('Portfolio');
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const publicUrl = profile?.slug ? `${origin}/${locale}/trainers/${profile.slug}` : '';
  const isPublished = profile?.is_published ?? false;

  const requirements = REQUIREMENTS.map((r) => ({ ...r, isDone: status ? r.done(status) : false }));
  const ready = requirements.every((r) => r.isDone);
  const unsaved = status?.dirty ?? false;
  // Unpublishing is always allowed; publishing needs the requirements met and saved.
  const canPublish = ready && !unsaved;

  const togglePublished = async (next: boolean) => {
    if (!profile || (next && !canPublish)) return;
    setBusy(true);
    try {
      await setPortfolioPublished(next, locale);
      onChanged({ ...profile, is_published: next });
      toast.success(next ? t('Portfolio published') : t('Portfolio unpublished'));
    } catch (e) {
      toast.error(getToastErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      toast.error(getToastErrorMessage(e));
    }
  };

  return (
    <div className="rounded-xl bg-card border border-border/60 overflow-hidden">
      <div
        className={`h-1 w-full transition-colors duration-500 ${isPublished ? 'bg-success' : 'bg-muted'}`}
      />
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-sm font-medium text-foreground">{t('Publish')}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge
              className={`text-xs ${
                isPublished
                  ? 'bg-success/10 text-success ring-1 ring-inset ring-success/20'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {isPublished ? t('Published') : t('Unpublished')}
            </Badge>
            {busy ? (
              <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            ) : (
              <Switch
                checked={isPublished}
                onCheckedChange={togglePublished}
                disabled={busy || !profile || (!isPublished && !canPublish)}
                aria-label={t('Publish')}
                aria-describedby={!isPublished ? 'publish-requirements' : undefined}
              />
            )}
          </div>
        </div>

        {!isPublished && (
          <div id="publish-requirements" className="space-y-2">
            {ready ? (
              <p className="text-xs text-muted-foreground">{t('publish_description')}</p>
            ) : (
              <>
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground/70">
                  {t('publish_requirements_title')}
                </p>
                <ul className="space-y-1">
                  {requirements.map((r) => (
                    <li key={r.key}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(r.anchor)}
                        className={`flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm transition-colors hover:bg-muted/50 ${
                          r.isDone ? 'text-muted-foreground' : 'text-foreground'
                        }`}
                      >
                        {r.isDone ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-warning" />
                        )}
                        <span className={r.isDone ? 'line-through decoration-success/50' : ''}>
                          {t(r.key)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {unsaved && <p className="text-xs text-warning">{t('publish_save_first')}</p>}
          </div>
        )}

        {isPublished && publicUrl && (
          <div className="flex items-center gap-1 min-w-0">
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-primary hover:underline truncate flex-1 min-w-0"
            >
              {publicUrl}
            </a>
            <button
              onClick={copy}
              className="shrink-0 p-1 rounded hover:bg-muted transition-colors"
              aria-label={t('Copy link')}
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-success" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-muted-foreground" />
              )}
            </button>
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 p-1 rounded hover:bg-muted transition-colors"
              aria-label={t('Open link')}
            >
              <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
