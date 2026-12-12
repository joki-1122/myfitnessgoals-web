'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { getAccountType, isTrainerOnlyRoute, isAthleteOnlyRoute } from '@/lib/account-utils';

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isChecking, setIsChecking] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      const token = localStorage.getItem('accessToken');

      if (!token) {
        router.replace('/login');
        setIsChecking(false);
        return;
      }

      const accountType = getAccountType();

      // Athlete on trainer-only route -> redirect to client home
      if (accountType === 'athlete' && isTrainerOnlyRoute(pathname)) {
        router.replace('/client/home');
        setIsChecking(false);
        return;
      }

      // Trainer on athlete-only route -> redirect to trainer home
      if (accountType === 'trainer' && isAthleteOnlyRoute(pathname)) {
        router.replace('/home');
        setIsChecking(false);
        return;
      }

      setIsAuthorized(true);
      setIsChecking(false);
    };

    checkAuth();
  }, [router, pathname]);

  if (isChecking) {
    return (
      <div className="flex items-center justify-center h-screen w-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
