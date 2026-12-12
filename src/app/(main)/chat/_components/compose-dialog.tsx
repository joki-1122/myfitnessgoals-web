'use client';

import { useState, useEffect, useRef } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Search, Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  getContractsPaginated,
  getTrainers,
  createChat,
  lookupClientByEmail,
} from '@/lib/services';
import { useProfile } from '@/context/profile-context';
import type { Trainer } from '@/models/trainer';
import { toast } from 'sonner';

interface Recipient {
  id: string;
  first_name: string;
  last_name: string;
}

interface ComposeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChatCreated: (chatId: string) => void;
}

export function ComposeDialog({ open, onOpenChange, onChatCreated }: ComposeDialogProps) {
  const t = useTranslations('Chat');
  const locale = useLocale();
  const { accountType, profileLoaded } = useProfile();
  // Athletes start chats with trainers; trainers start chats with their clients.
  const isAthlete = accountType === 'athlete';
  const [search, setSearch] = useState('');
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  // Roster is loaded once per dialog mount (per locale + role) — reopening doesn't refetch
  const loadedForKeyRef = useRef<string | null>(null);

  useEffect(() => {
    // Wait for the profile — accountType defaults to 'trainer' until it loads, which
    // would otherwise fetch the wrong roster (clients) for an athlete on a cold open.
    if (!open || !profileLoaded) return;
    const key = `${locale}:${accountType}`;
    if (loadedForKeyRef.current === key) return;
    loadedForKeyRef.current = key;
    setLoading(true);
    (async () => {
      // Page through the full roster — a single page would silently hide
      // recipients beyond the first page from the (client-side) search
      const PAGE_SIZE = 100;
      const MAX_PAGES = 20; // safety cap: 2000 recipients
      const unique = new Map<string, Recipient>();
      for (let page = 1; page <= MAX_PAGES; page++) {
        if (isAthlete) {
          const res = await getTrainers(locale, page, PAGE_SIZE);
          const items: Trainer[] = res.data.items ?? [];
          for (const trainer of items) {
            if (!unique.has(trainer.id)) {
              unique.set(trainer.id, {
                id: trainer.id,
                first_name: trainer.first_name,
                last_name: trainer.last_name,
              });
            }
          }
          if (items.length < PAGE_SIZE) break;
        } else {
          const res = await getContractsPaginated(locale, page, PAGE_SIZE, undefined, 'active');
          const items = res.data.items ?? [];
          for (const contract of items) {
            if (contract.client && !unique.has(contract.client_id)) {
              unique.set(contract.client_id, {
                id: contract.client_id,
                first_name: contract.client.first_name,
                last_name: contract.client.last_name,
              });
            }
          }
          if (items.length < PAGE_SIZE) break;
        }
      }
      setRecipients(Array.from(unique.values()));
    })()
      .catch((err) => {
        loadedForKeyRef.current = null; // allow retry on next open
        console.error(err);
      })
      .finally(() => setLoading(false));
  }, [open, profileLoaded, locale, accountType, isAthlete]);

  // Email search (trainers only): a trainer can start a chat with any client by email —
  // mirrors the contract "find client by email" flow. Triggered when the query is an
  // email so they aren't limited to the active-contract roster.
  const isEmailQuery = !isAthlete && search.includes('@');
  const [emailSearching, setEmailSearching] = useState(false);
  const [emailSearched, setEmailSearched] = useState(false);
  const [emailResult, setEmailResult] = useState<Recipient | null>(null);

  useEffect(() => {
    if (!isEmailQuery) {
      setEmailSearching(false);
      setEmailSearched(false);
      setEmailResult(null);
      return;
    }
    const value = search.trim();
    // Wait for a plausibly-complete address before hitting the exact-match endpoint.
    if (!/^\S+@\S+\.\S+$/.test(value)) {
      setEmailSearching(false);
      setEmailSearched(false);
      setEmailResult(null);
      return;
    }
    let cancelled = false;
    setEmailSearching(true);
    setEmailSearched(false);
    const timer = setTimeout(async () => {
      try {
        const res = await lookupClientByEmail(value, locale);
        if (!cancelled) setEmailResult(res.data);
      } catch {
        if (!cancelled) setEmailResult(null);
      } finally {
        if (!cancelled) {
          setEmailSearching(false);
          setEmailSearched(true);
        }
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, isEmailQuery, locale]);

  const filtered = recipients.filter((r) => {
    if (!search.trim()) return true;
    return `${r.first_name} ${r.last_name}`.toLowerCase().includes(search.toLowerCase());
  });

  const handleSelect = async (recipient: Recipient) => {
    setCreating(recipient.id);
    try {
      const res = await createChat(locale, recipient.id);
      onChatCreated(res.data.chat_id);
      onOpenChange(false);
      setSearch('');
    } catch {
      toast.error(t('create_chat_error'));
    } finally {
      setCreating(null);
    }
  };

  const renderRecipient = (recipient: Recipient) => (
    <button
      key={recipient.id}
      onClick={() => handleSelect(recipient)}
      disabled={creating === recipient.id}
      className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-secondary/50 transition-colors text-left"
    >
      <Avatar className="h-8 w-8">
        <AvatarFallback className="text-xs font-medium bg-primary/10 text-primary">
          {recipient.first_name[0]}
          {recipient.last_name[0]}
        </AvatarFallback>
      </Avatar>
      <span className="text-sm flex-1">
        {recipient.first_name} {recipient.last_name}
      </span>
      {creating === recipient.id && (
        <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
      )}
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm p-0 gap-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-3 border-b border-border/40">
          <DialogTitle className="text-sm font-medium">{t('new_message')}</DialogTitle>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAthlete ? t('search_trainer') : t('search_client_or_email')}
              className="pl-8 h-8 text-sm bg-secondary/40 border-0 focus-visible:ring-1"
            />
          </div>
        </DialogHeader>

        <div className="max-h-64 overflow-y-auto py-1">
          {isEmailQuery ? (
            emailSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : emailResult ? (
              renderRecipient(emailResult)
            ) : emailSearched ? (
              <p className="text-center text-sm text-muted-foreground py-8">
                {t('client_not_found_email')}
              </p>
            ) : (
              <p className="text-center text-sm text-muted-foreground py-8">
                {t('email_search_hint')}
              </p>
            )
          ) : loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              {isAthlete ? t('no_trainers') : t('no_clients')}
            </p>
          ) : (
            filtered.map(renderRecipient)
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
