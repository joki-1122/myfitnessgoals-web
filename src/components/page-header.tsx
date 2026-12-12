'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { LucideIcon } from 'lucide-react';
import { itemVariants } from '@/lib/animations';
import { cn } from '@/lib/utils';

interface StatItem {
  value: string | number;
  label: string;
}

interface PageHeaderProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  stats?: StatItem[];
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({
  icon: Icon,
  title,
  description,
  stats,
  action,
  className,
}: PageHeaderProps) {
  return (
    <motion.div variants={itemVariants} className={cn('mb-6', className)}>
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            {Icon && (
              <Icon aria-hidden="true" className="w-4 h-4 text-muted-foreground/80 shrink-0" />
            )}
            <h1 className="font-display text-[26px] sm:text-[28px] font-light text-foreground tracking-tight leading-tight">
              {title}
            </h1>
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {stats && stats.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {stats.map((stat, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 bg-secondary/60 rounded-full px-3 py-1 text-[13px] text-foreground whitespace-nowrap"
                >
                  <span className="font-medium tabular-nums">{stat.value}</span>
                  <span className="text-muted-foreground">{stat.label}</span>
                </span>
              ))}
            </div>
          )}
          {action}
        </div>
      </div>
    </motion.div>
  );
}
