import { Benefit } from '@/types/landing';
import {
  FiTarget,
  FiTrendingUp,
  FiUsers,
  FiCalendar,
  FiAward,
  FiActivity,
  FiClipboard,
  FiPieChart,
  FiZap,
} from 'react-icons/fi';
import { createIcon } from '@/lib/landing-utils';

export const benefits: Benefit[] = [
  {
    eyebrow: 'For athletes',
    title: 'Mobile App for Athletes',
    description:
      'A powerful mobile app designed for fitness enthusiasts to track workouts and achieve their goals on the go.',
    imageSrc: '/images/benefit1.svg',
    imageAlt: 'Mobile app interface showing exercises and routines',
    bullets: [
      {
        title: 'Exercise Library',
        description: 'Access a comprehensive library of exercises with detailed instructions.',
        icon: createIcon(FiActivity, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Personalized Routines',
        description: 'Follow custom routines assigned by your trainer or create your own.',
        icon: createIcon(FiCalendar, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Progress Tracking',
        description: 'Monitor your improvements and stay motivated with visual progress.',
        icon: createIcon(FiTrendingUp, 'w-5 h-5 text-primary'),
      },
    ],
  },
  {
    eyebrow: 'For trainers',
    title: 'Web Platform for Trainers',
    description:
      'A comprehensive web application for fitness professionals to manage clients and deliver results efficiently.',
    imageSrc: '/images/benefit2.svg',
    imageAlt: 'Web dashboard for trainers to manage clients and routines',
    bullets: [
      {
        title: 'Client Management',
        description:
          'Easily manage multiple clients and their workout programs from one dashboard.',
        icon: createIcon(FiUsers, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Routine Builder',
        description: 'Create and assign customized routines to clients with an intuitive builder.',
        icon: createIcon(FiClipboard, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Performance Analytics',
        description:
          'Track client progress and optimize their training programs with data insights.',
        icon: createIcon(FiPieChart, 'w-5 h-5 text-primary'),
      },
    ],
  },
  {
    eyebrow: 'Together',
    title: 'Achieve Goals Together',
    description:
      'Connect trainers with clients seamlessly. Set targets, track progress, and celebrate every milestone.',
    imageSrc: '/images/benefit3.svg',
    imageAlt: 'Progress tracking and goal setting interface',
    bullets: [
      {
        title: 'Goal Setting',
        description: 'Define clear, achievable fitness goals to stay motivated.',
        icon: createIcon(FiTarget, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Milestone Tracking',
        description: 'Celebrate achievements and stay motivated with visual progress indicators.',
        icon: createIcon(FiAward, 'w-5 h-5 text-primary'),
      },
      {
        title: 'Real-time Sync',
        description: 'Trainers and clients stay connected with real-time workout updates.',
        icon: createIcon(FiZap, 'w-5 h-5 text-primary'),
      },
    ],
  },
];
