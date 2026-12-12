import Image from 'next/image';
import { cn } from '@/lib/utils';

interface AppLogoProps {
  width?: number;
  height?: number;
  className?: string;
}

export function AppLogo({ width = 100, height = 100, className }: AppLogoProps) {
  return (
    <Image
      src="/images/mfg-logo-mark.png"
      alt="logo"
      width={width}
      height={height}
      className={cn('object-contain -translate-x-[2.5%]', className)}
      priority
    />
  );
}
