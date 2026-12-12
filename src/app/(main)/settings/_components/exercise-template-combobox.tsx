'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronsUpDown, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { searchExerciseTemplates } from '@/lib/services';
import type { ExerciseTemplate } from '@/models/workout-import';

const MODALITY_KEYS: Record<string, string> = {
  weight_and_reps: 'modality_weight_and_reps',
  bodyweight_reps: 'modality_bodyweight_reps',
  weighted_bodyweight: 'modality_weighted_bodyweight',
  assisted_bodyweight: 'modality_assisted_bodyweight',
  duration: 'modality_duration',
  distance: 'modality_distance',
  reps_only: 'modality_reps_only',
  cardio: 'modality_cardio',
};

interface Props {
  selectedId: string | null;
  selectedName: string | null;
  onSelect: (template: ExerciseTemplate) => void;
  placeholder?: string;
}

export function ExerciseTemplateCombobox({
  selectedId,
  selectedName,
  onSelect,
  placeholder,
}: Props) {
  const locale = useLocale();
  const t = useTranslations('Settings');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ExerciseTemplate[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const search = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResults([]);
        return;
      }
      setLoading(true);
      try {
        const res = await searchExerciseTemplates(q, locale);
        setResults(res.data.items ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    },
    [locale],
  );

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    [],
  );

  const handleInput = (q: string) => {
    setQuery(q);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(q), 300);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setQuery('');
      setResults([]);
    }
    setOpen(next);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between font-normal text-sm h-9"
        >
          <span className={cn('truncate', !selectedName && 'text-muted-foreground')}>
            {selectedName ?? placeholder ?? t('exercise_search_placeholder')}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[340px] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput
            placeholder={t('exercise_type_to_search')}
            value={query}
            onValueChange={handleInput}
          />
          <CommandList>
            {loading && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            )}
            {!loading && !query.trim() && (
              <div className="py-6 text-center text-xs text-muted-foreground">
                {t('exercise_type_to_search_hint')}
              </div>
            )}
            {!loading && query.trim() && results.length === 0 && (
              <CommandEmpty>{t('exercise_no_results')}</CommandEmpty>
            )}
            {!loading && results.length > 0 && (
              <CommandGroup>
                {results.map((tmpl) => (
                  <CommandItem
                    key={tmpl.id}
                    value={tmpl.id}
                    onSelect={() => {
                      onSelect(tmpl);
                      handleOpenChange(false);
                    }}
                    className="items-start gap-2 py-2.5"
                  >
                    <Check
                      className={cn(
                        'mt-0.5 h-4 w-4 flex-shrink-0',
                        selectedId === tmpl.id ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-normal leading-snug">{tmpl.name}</p>
                      <p className="text-xs text-muted-foreground capitalize mt-0.5">
                        {[
                          tmpl.primary_muscle_groups.join(', '),
                          tmpl.equipments?.[0],
                          tmpl.modality
                            ? MODALITY_KEYS[tmpl.modality]
                              ? t(MODALITY_KEYS[tmpl.modality])
                              : tmpl.modality
                            : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
