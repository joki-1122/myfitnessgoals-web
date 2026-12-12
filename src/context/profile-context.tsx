'use client';

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { useLocale } from 'next-intl';
import {
  getProfile,
  getClientProfile,
  getContractsPaginated,
  getSubscriptionStatus,
} from '@/lib/services';
import { type AccountType, getAccountType } from '@/lib/account-utils';

interface ProfileContextType {
  profileImageUrl: string | null;
  firstName: string | null;
  lastName: string | null;
  accountType: AccountType;
  hasFreeAccess: boolean;
  profileLoaded: boolean;
  pendingContracts: number;
  setProfileImageUrl: (url: string | null) => void;
  refreshProfile: () => Promise<void>;
  refreshPendingContracts: () => Promise<void>;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [lastName, setLastName] = useState<string | null>(null);
  const [accountType, setAccountType] = useState<AccountType>('trainer');
  const [hasFreeAccess, setHasFreeAccess] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [pendingContracts, setPendingContracts] = useState(0);

  const refreshPendingContracts = useCallback(async () => {
    try {
      const currentAccountType = getAccountType();
      // Fetch a window of pending contracts and count only those waiting on
      // the current user (initiated by the OTHER party). Contracts the user
      // initiated themselves are pending on the counterpart, so they don't
      // belong in this "needs my action" badge.
      const response = await getContractsPaginated(locale, 1, 100, undefined, 'pending');
      const items: { initiated_by?: string }[] = response.data.items ?? [];
      const otherParty = currentAccountType === 'trainer' ? 'client' : 'trainer';
      const actionable = items.filter((c) => c.initiated_by === otherParty).length;
      setPendingContracts(actionable);
    } catch {
      // silently ignore — badge is non-critical
    }
  }, [locale]);

  const refreshProfile = useCallback(async () => {
    try {
      const currentAccountType = getAccountType();
      setAccountType(currentAccountType);

      const response =
        currentAccountType === 'athlete'
          ? await getClientProfile(locale)
          : await getProfile(locale);
      const userData = response.data;

      if (userData.first_name) {
        setFirstName(userData.first_name);
        localStorage.setItem('first_name', userData.first_name);
      }
      if (userData.last_name) {
        setLastName(userData.last_name);
        localStorage.setItem('last_name', userData.last_name);
      }

      // /trainers/me does not expose has_free_access (the DTO is also returned on
      // public/sync/contract endpoints, so we don't want to leak it there). Read
      // it from /subscriptions/status instead, which is self-scoped and is the
      // source of truth for billing entitlements.
      if (currentAccountType === 'trainer') {
        try {
          const subResponse = await getSubscriptionStatus(locale);
          setHasFreeAccess(subResponse.data.has_free_access === true);
        } catch {
          setHasFreeAccess(userData.has_free_access === true);
        }
      } else {
        setHasFreeAccess(false);
      }

      // Find profile image in assets
      const profileImage = userData.assets?.find(
        (asset: { type: string; url: string }) => asset.type === 'profile_image',
      );
      setProfileImageUrl(profileImage?.url || null);
      setProfileLoaded(true);
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    }
  }, [locale]);

  useEffect(() => {
    // Load from localStorage first for immediate display
    setFirstName(localStorage.getItem('first_name'));
    setLastName(localStorage.getItem('last_name'));
    setAccountType(getAccountType());

    // Then fetch profile and pending contracts count
    refreshProfile();
    refreshPendingContracts();
  }, [refreshProfile, refreshPendingContracts]);

  return (
    <ProfileContext.Provider
      value={{
        profileImageUrl,
        firstName,
        lastName,
        accountType,
        hasFreeAccess,
        profileLoaded,
        pendingContracts,
        setProfileImageUrl,
        refreshProfile,
        refreshPendingContracts,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}
