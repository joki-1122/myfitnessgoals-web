import { Stat } from '@/types/landing';
import { FiSmartphone, FiMonitor, FiDollarSign, FiShield } from 'react-icons/fi';
import { createIcon } from '@/lib/landing-utils';

export const stats: Stat[] = [
  {
    value: 'iOS & Android',
    label: 'Mobile App',
    icon: createIcon(FiSmartphone, 'w-6 h-6 text-primary'),
  },
  {
    value: 'Web Platform',
    label: 'For Trainers',
    icon: createIcon(FiMonitor, 'w-6 h-6 text-primary'),
  },
  {
    value: 'Free',
    label: 'For Athletes',
    icon: createIcon(FiDollarSign, 'w-6 h-6 text-primary'),
  },
  {
    value: 'Secure',
    label: 'Data Protection',
    icon: createIcon(FiShield, 'w-6 h-6 text-primary'),
  },
];
