import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { exchangeAzureToken } from '@/lib/adminServices';
import axios from 'axios';
import AdminLayoutClient from '../_components/admin-layout-client';
import { isProductionEnv } from '@/lib/env';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.isAdmin) {
    redirect('/admin/login');
  }

  const azureToken = session.azureAccessToken;
  if (!azureToken) {
    redirect('/admin/signout?callbackUrl=/admin/login');
  }

  let backendToken: string;
  try {
    backendToken = await exchangeAzureToken(azureToken);
  } catch (err) {
    const axiosErr = axios.isAxiosError(err)
      ? err
      : axios.isAxiosError((err as { cause?: unknown })?.cause)
        ? ((err as { cause: unknown }).cause as import('axios').AxiosError)
        : null;
    if (axiosErr?.response?.status === 401) {
      redirect('/admin/signout?callbackUrl=/admin');
    }

    return (
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md space-y-2 rounded-xl bg-card border border-border/60 text-foreground p-8 text-center">
          <h1 className="text-[15px] font-medium">Backend unavailable</h1>
          <p className="text-muted-foreground text-sm">
            Could not connect to the admin backend. Please try again later.
          </p>
          <Link href="/admin/signout?callbackUrl=/admin/login" className="text-sm underline">
            Sign out and try again
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminLayoutClient
      token={backendToken}
      adminName={session.user?.name ?? session.user?.email ?? 'Admin'}
      showJobsQa={!isProductionEnv}
    >
      {children}
    </AdminLayoutClient>
  );
}
