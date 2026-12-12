import * as React from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Command,
  CommandInput,
  CommandItem,
  CommandList,
  CommandEmpty,
} from '@/components/ui/command';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useTranslations } from 'next-intl';

interface MultiSelectProps {
  options: string[];
  selected: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  className?: string;
  popoverSide?: 'top' | 'bottom' | 'left' | 'right';
}

export const MultiSelect: React.FC<MultiSelectProps> = ({
  options,
  selected,
  onChange,
  placeholder = 'Select options',
  className,
  popoverSide,
}) => {
  const toggle = (value: string) => {
    console.log('Toggling:', value); // Debug log
    const isSelected = selected.includes(value);
    const newSelected = isSelected ? selected.filter((v) => v !== value) : [...selected, value];
    onChange(newSelected);
  };
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const t = useTranslations();

  return (
    <div className={`grid gap-1.5 ${className ?? ''}`} ref={dialogRef}>
      <Popover modal={true}>
        <PopoverTrigger asChild className="overflow-hidden h-auto">
          <Button
            variant="outline"
            className="justify-start w-full min-h-[2.5rem] flex-wrap"
            size={undefined}
          >
            {selected.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {selected.map((item) => (
                  <Badge key={item} variant="secondary" className="flex items-center gap-1">
                    {t(item)}
                  </Badge>
                ))}
              </div>
            ) : (
              <span className="text-muted-foreground">{placeholder}</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[300px] p-0"
          container={dialogRef.current}
          side={popoverSide}
          align="center"
        >
          <Command className={undefined}>
            <CommandInput placeholder={t('Filter') + '...'} className={undefined} />
            <CommandList className={undefined}>
              <CommandEmpty>{t('No results found')}</CommandEmpty>
              {options.map((option) => (
                <CommandItem
                  key={option}
                  onMouseDown={(e: React.MouseEvent<HTMLDivElement>) => {
                    e.preventDefault();
                    toggle(option);
                  }}
                  value={t(option)}
                  className={undefined}
                >
                  {t(option)}
                  {selected.includes(option) && <span className="ml-auto">✔</span>}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  );
};
