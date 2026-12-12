import { ReactNode } from 'react';

export interface MenuItem {
  text: string;
  url: string;
}

export interface HeroDetails {
  heading: string;
  subheading: string;
  centerImageSrc: string;
}

export interface Benefit {
  eyebrow: string;
  title: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  bullets: BenefitBulletItem[];
}

export interface BenefitBulletItem {
  title: string;
  description: string;
  icon: ReactNode;
}

export interface FAQItem {
  question: string;
  answer: string;
}

export interface Stat {
  value: string;
  label: string;
  icon: ReactNode;
}

export interface CTAContent {
  heading: string;
  subheading: string;
  buttonText: string;
  buttonLink: string;
}

export interface SiteDetails {
  siteName: string;
  siteUrl: string;
  description: string;
  logoUrl?: string;
  appStoreUrl: string;
  playStoreUrl: string;
  deepLinkScheme?: string;
}
