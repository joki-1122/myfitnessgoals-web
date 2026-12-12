'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Copy, Loader2, Pencil, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getErrorMessage, getFieldErrors, getToastErrorMessage } from '@/lib/errorHandler';
import { getMyInvite, updateMyInvite, type TrainerInvite } from '@/lib/services';

// 0 = ongoing: contracts from the invite have no end date (#242).
const ONGOING_MONTHS = 0;
const CONTRACT_MONTH_OPTIONS = [ONGOING_MONTHS, 1, 2, 3, 6, 12];
const MIN_CODE_LENGTH = 4;
const MAX_CODE_LENGTH = 16;

/** Same rules as the backend: upper case, letters and digits only. */
function cleanCode(value: string) {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, MAX_CODE_LENGTH);
}

/** A free alternative the backend suggests when a code is taken. */
function codeSuggestion(error: unknown): string | null {
  const fromError = getFieldErrors(error)?.suggestion;
  if (fromError) return fromError;
  const data = (error as { response?: { data?: { fields?: Record<string, string> } } })?.response
    ?.data;
  return data?.fields?.suggestion ?? null;
}

/**
 * Trainer's personal invite (#356): a code and link to share with clients who
 * aren't in the app yet. Clients who join get a pending contract to accept.
 */
export function InviteClientsDialog() {
  const t = useTranslations('Invite');
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [invite, setInvite] = useState<TrainerInvite | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState<'code' | 'link' | null>(null);
  // Personal code editor (#371).
  const [editingCode, setEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const load = async () => {
    setIsLoading(true);
    try {
      setInvite((await getMyInvite(locale)).data);
    } catch (error) {
      toast.error(getToastErrorMessage(error));
      setOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    setEditingCode(false);
    if (next) load();
  };

  const startEditingCode = () => {
    if (!invite) return;
    setCodeDraft(invite.code);
    setCodeError(null);
    setSuggestion(null);
    setEditingCode(true);
  };

  const saveCode = async (value: string) => {
    if (!invite) return;
    const code = cleanCode(value);
    if (code === invite.code) {
      setEditingCode(false);
      return;
    }
    setIsSaving(true);
    setCodeError(null);
    setSuggestion(null);
    try {
      setInvite((await updateMyInvite({ code }, locale)).data);
      setEditingCode(false);
      toast.success(t('code_saved'));
    } catch (error) {
      setCodeDraft(code);
      setCodeError(getErrorMessage(error, t('code_save_failed')));
      setSuggestion(codeSuggestion(error));
    } finally {
      setIsSaving(false);
    }
  };

  const copy = async (what: 'code' | 'link', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error(t('copy_failed'));
    }
  };

  const share = async () => {
    if (!invite) return;
    const text = t('share_text', { code: invite.code });
    if (navigator.share) {
      try {
        await navigator.share({ title: t('share_title'), text, url: invite.link });
      } catch {
        // user closed the share sheet
      }
      return;
    }
    copy('link', `${text} ${invite.link}`);
  };

  const changeMonths = async (value: string) => {
    if (!invite) return;
    setIsSaving(true);
    try {
      setInvite((await updateMyInvite({ contract_months: Number(value) }, locale)).data);
      toast.success(t('saved'));
    } catch (error) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="rounded-full">
          <Share2 className="h-4 w-4 mr-2" />
          {t('invite_clients')}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('dialog_title')}</DialogTitle>
          <DialogDescription>{t('dialog_description')}</DialogDescription>
        </DialogHeader>

        {isLoading || !invite ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-5">
            {editingCode ? (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  saveCode(codeDraft);
                }}
              >
                <Label htmlFor="invite-code">{t('your_code')}</Label>
                <Input
                  id="invite-code"
                  value={codeDraft}
                  onChange={(e) => {
                    setCodeDraft(cleanCode(e.target.value));
                    setCodeError(null);
                    setSuggestion(null);
                  }}
                  maxLength={MAX_CODE_LENGTH}
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={!!codeError}
                  aria-describedby="invite-code-hint"
                  className="h-12 rounded-xl text-center font-mono text-lg tracking-[0.2em]"
                />
                <p id="invite-code-hint" className="text-xs text-muted-foreground">
                  {t('code_hint')}
                </p>
                {codeError && (
                  <div role="alert" className="space-y-1">
                    <p className="text-sm text-error">{codeError}</p>
                    {suggestion && (
                      <Button
                        type="button"
                        variant="link"
                        className="h-auto p-0 text-sm"
                        onClick={() => saveCode(suggestion)}
                        disabled={isSaving}
                      >
                        {t('use_suggestion', { code: suggestion })}
                      </Button>
                    )}
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => setEditingCode(false)}
                    disabled={isSaving}
                  >
                    {t('cancel')}
                  </Button>
                  <Button
                    type="submit"
                    className="rounded-full"
                    disabled={isSaving || codeDraft.length < MIN_CODE_LENGTH}
                  >
                    {isSaving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {t('save_code')}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-1.5">
                <Label>{t('your_code')}</Label>
                <div className="flex items-center gap-2">
                  <div className="min-w-0 flex-1 truncate rounded-xl border border-border bg-muted/50 px-4 py-3 text-center font-mono text-xl tracking-[0.2em]">
                    {invite.code}
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 shrink-0 rounded-xl"
                    onClick={startEditingCode}
                    aria-label={t('edit_code')}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-12 w-12 shrink-0 rounded-xl"
                    onClick={() => copy('code', invite.code)}
                    aria-label={t('copy_code')}
                  >
                    {copied === 'code' ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label>{t('link')}</Label>
              <div className="flex items-center gap-2">
                <p className="flex-1 truncate rounded-xl border border-border px-4 py-3 text-sm text-muted-foreground">
                  {invite.link}
                </p>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-11 w-11 rounded-xl"
                  onClick={() => copy('link', invite.link)}
                  aria-label={t('copy_link')}
                >
                  {copied === 'link' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="invite-months">{t('contract_length')}</Label>
              <Select
                value={String(invite.contract_months)}
                onValueChange={changeMonths}
                disabled={isSaving}
              >
                <SelectTrigger id="invite-months" className="rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Array.from(new Set([...CONTRACT_MONTH_OPTIONS, invite.contract_months]))
                    .sort((a, b) => a - b)
                    .map((months) => (
                      <SelectItem key={months} value={String(months)}>
                        {months === ONGOING_MONTHS ? t('ongoing') : t('months', { count: months })}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {invite.contract_months === ONGOING_MONTHS
                  ? t('contract_length_hint_ongoing')
                  : t('contract_length_hint')}
              </p>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-sm text-muted-foreground">
                {t('joined_count', { count: invite.joined_count })}
              </p>
              <Button className="rounded-full" onClick={share}>
                <Share2 className="h-4 w-4 mr-2" />
                {t('share')}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
