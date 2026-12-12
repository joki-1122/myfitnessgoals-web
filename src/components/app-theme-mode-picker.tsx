'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';

interface ModeToggleProps {
  className?: string;
  ariaLabel?: string;
}

export function ModeToggle({ className, ariaLabel = 'Toggle theme' }: ModeToggleProps) {
  const { theme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      className={`relative shrink-0 ${className ?? ''}`}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label={ariaLabel}
    >
      <Sun className="h-[1.2rem] w-[1.2rem] rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
      <Moon className="absolute h-[1.2rem] w-[1.2rem] rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
    </Button>
  );
}

export default ModeToggle;
