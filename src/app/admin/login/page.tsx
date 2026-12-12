'use client';

import { Suspense } from 'react';
import { signIn, getSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/errorHandler';

export default function AdminLogin() {
  return (
    <Suspense fallback={<AdminLoginFallback />}>
      <AdminLoginContent />
    </Suspense>
  );
}

function AdminLoginContent() {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    // Check if user is already authenticated
    const checkSession = async () => {
      const session = await getSession();
      if (session?.user?.isAdmin) {
        router.push('/admin');
      }
    };
    checkSession();
  }, [router]);

  useEffect(() => {
    const error = searchParams.get('error');
    if (!error) return;

    if (error === 'OAuthCallback') {
      toast.error(
        'Azure AD callback failed. Check Azure client secret, tenant, and app registration settings.',
      );
      return;
    }

    toast.error(`Sign-in failed: ${error}`);
  }, [searchParams]);

  const handleSignIn = async () => {
    setIsLoading(true);
    try {
      await signIn('azure-ad', {
        callbackUrl: '/admin',
      });
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to sign in'));
      setIsLoading(false);
    } finally {
      // NextAuth redirects away on OAuth flow; keep button disabled until navigation.
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-card border border-border/60 p-8">
        <div className="text-center">
          <h1 className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground">
            Admin Login
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Sign in with your @example.com account to access the admin panel
          </p>
        </div>

        <Button
          onClick={handleSignIn}
          disabled={isLoading}
          className="w-full rounded-full"
          variant={undefined}
          size={undefined}
        >
          {isLoading ? 'Signing in...' : 'Sign in with Azure AD'}
        </Button>

        <Button
          onClick={() => router.push('/login')}
          variant="ghost"
          className="w-full rounded-full"
          size={undefined}
        >
          Back to login
        </Button>
      </div>
    </div>
  );
}

function AdminLoginFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-6 rounded-xl bg-card border border-border/60 p-8">
        <div className="text-center">
          <h1 className="text-[26px] sm:text-[28px] font-light tracking-tight text-foreground">
            Admin Login
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Sign in with your @example.com account to access the admin panel
          </p>
        </div>
      </div>
    </div>
  );
}
