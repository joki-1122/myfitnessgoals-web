import { FiInstagram, FiFacebook, FiLinkedin, FiTwitter, FiGlobe } from 'react-icons/fi';
import { SiYoutube, SiTiktok } from 'react-icons/si';
import type { IconType } from 'react-icons';

export interface SocialPlatformMeta {
  icon: IconType;
  label: string;
  hoverClass: string;
  brandBgClass: string;
}

export const SOCIAL_PLATFORMS: Record<string, SocialPlatformMeta> = {
  instagram: {
    icon: FiInstagram,
    label: 'Instagram',
    hoverClass: 'hover:text-pink-500',
    brandBgClass: 'bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400',
  },
  facebook: {
    icon: FiFacebook,
    label: 'Facebook',
    hoverClass: 'hover:text-blue-600',
    brandBgClass: 'bg-[#1877F2]',
  },
  youtube: {
    icon: SiYoutube,
    label: 'YouTube',
    hoverClass: 'hover:text-red-600',
    brandBgClass: 'bg-[#FF0000]',
  },
  tiktok: {
    icon: SiTiktok,
    label: 'TikTok',
    hoverClass: 'hover:text-foreground',
    brandBgClass: 'bg-black',
  },
  linkedin: {
    icon: FiLinkedin,
    label: 'LinkedIn',
    hoverClass: 'hover:text-blue-700',
    brandBgClass: 'bg-[#0A66C2]',
  },
  twitter: {
    icon: FiTwitter,
    label: 'X (Twitter)',
    hoverClass: 'hover:text-sky-500',
    brandBgClass: 'bg-black',
  },
};

/** Fallback for unknown platforms */
export const DEFAULT_SOCIAL: SocialPlatformMeta = {
  icon: FiGlobe,
  label: 'Website',
  hoverClass: 'hover:text-primary',
  brandBgClass: 'bg-muted',
};

export function getSocialMeta(platform: string): SocialPlatformMeta {
  return SOCIAL_PLATFORMS[platform.toLowerCase()] ?? DEFAULT_SOCIAL;
}

/** Extract a display handle from a social profile URL. */
export function extractHandle(platform: string, url: string): string {
  try {
    const pathname = new URL(url).pathname.replace(/\/$/, '');
    const parts = pathname.split('/').filter(Boolean);

    switch (platform.toLowerCase()) {
      case 'instagram':
      case 'twitter':
      case 'tiktok':
        return parts[0] ? `@${parts[0].replace(/^@/, '')}` : url;
      case 'facebook':
        return parts[0] ? `/${parts[0]}` : url;
      case 'youtube':
        if (parts[0]?.startsWith('@')) return parts[0];
        if ((parts[0] === 'c' || parts[0] === 'channel' || parts[0] === 'user') && parts[1])
          return `@${parts[1]}`;
        return parts[0] ? `@${parts[0]}` : url;
      case 'linkedin':
        if ((parts[0] === 'in' || parts[0] === 'company') && parts[1]) return parts[1];
        return parts[0] ?? url;
      default:
        return new URL(url).hostname.replace(/^www\./, '');
    }
  } catch {
    return url;
  }
}
