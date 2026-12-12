'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { Loader2, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { getContractsPaginated } from '@/lib/services';

export interface PickedClient {
  id: string;
  name: string;
  avatarUrl?: string;
}

interface ContractRecord {
  id: string;
  client_id: string;
  client?: {
    id: string;
    first_name: string;
    last_name: string;
    assets?: { type: string; url: string }[];
  };
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export interface ClientPickerProps {
  locale: string;
  selectedClientId: string | null;
  onSelect: (client: PickedClient) => void;
  /** Contract status to filter by — defaults to 'active' */
  status?: string;
  className?: string;
  listClassName?: string;
}

const PAGE_SIZE = 100;
const MAX_PAGES = 20;

export function ClientPicker({
  locale,
  selectedClientId,
  onSelect,
  status = 'active',
  className,
  listClassName,
}: ClientPickerProps) {
  const t = useTranslations('ClientPicker');
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    (async () => {
      const unique = new Map<string, ContractRecord>();
      for (let page = 1; page <= MAX_PAGES; page++) {
        const res = await getContractsPaginated(locale, page, PAGE_SIZE, undefined, status);
        const items: ContractRecord[] = res.data.items ?? [];
        for (const contract of items) {
          if (!unique.has(contract.client_id)) unique.set(contract.client_id, contract);
        }
        if (items.length < PAGE_SIZE) break;
      }
      setContracts(Array.from(unique.values()));
    })()
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [locale, status]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!search.trim()) return contracts;
    const q = search.toLowerCase();
    return contracts.filter((c) => {
      const name = c.client
        ? `${c.client.first_name} ${c.client.last_name}`.toLowerCase()
        : c.client_id.toLowerCase();
      return name.includes(q);
    });
  }, [contracts, search]);

  return (
    <div className={cn('space-y-3', className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder={t('search_placeholder')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-8 h-8 text-sm"
        />
      </div>
      <div className={cn('border rounded-lg overflow-hidden h-56 overflow-y-auto', listClassName)}>
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-full gap-2 text-center px-3">
            <p className="text-xs text-destructive">{t('error')}</p>
            <Button variant="outline" size="sm" onClick={load}>
              {t('retry')}
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
            {search ? t('no_results') : t('no_clients')}
          </div>
        ) : (
          <div className="divide-y">
            {filtered.map((contract) => {
              const clientId = contract.client?.id ?? contract.client_id;
              const name = contract.client
                ? `${contract.client.first_name} ${contract.client.last_name}`
                : contract.client_id;
              const avatarUrl = contract.client?.assets?.find(
                (a) => a.type === 'profile_image',
              )?.url;
              const isSelected = selectedClientId === clientId;
              return (
                <button
                  key={contract.id}
                  type="button"
                  onClick={() => onSelect({ id: clientId, name, avatarUrl })}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3 py-2.5 text-left transition-colors',
                    isSelected ? 'bg-primary/5' : 'hover:bg-muted/50',
                  )}
                >
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarImage src={avatarUrl} alt={name} />
                    <AvatarFallback className="text-[10px] font-medium bg-primary/10 text-primary">
                      {getInitials(name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm truncate flex-1 min-w-0">{name}</span>
                  <span
                    className={cn(
                      'flex-none w-4 h-4 rounded-full border-2 shrink-0',
                      isSelected ? 'bg-primary border-primary' : 'border-border',
                    )}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
