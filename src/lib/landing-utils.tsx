import { ReactNode } from 'react';
import { IconType } from 'react-icons';

export function createIcon(Icon: IconType, className?: string): ReactNode {
  return <Icon className={className || 'w-5 h-5'} />;
}
