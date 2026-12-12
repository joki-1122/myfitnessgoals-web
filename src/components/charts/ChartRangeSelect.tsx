'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChartRangePreset } from '@/lib/chart-range';

interface ChartRangeSelectProps {
  value: ChartRangePreset;
  onChange: (value: ChartRangePreset) => void;
  labels: Partial<Record<ChartRangePreset, string>>;
  className?: string;
  options?: ChartRangePreset[];
}

export default function ChartRangeSelect({
  value,
  onChange,
  labels,
  className = 'h-9 w-[112px] shrink-0 text-xs',
  options = ['30d', '90d', '180d', '365d'],
}: ChartRangeSelectProps) {
  return (
    <Select value={value} onValueChange={(next) => onChange(next as ChartRangePreset)}>
      <SelectTrigger className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {options.map((option) => (
          <SelectItem key={option} value={option}>
            {labels[option]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
