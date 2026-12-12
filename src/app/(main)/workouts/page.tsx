'use client';

import { useEffect, useState, useCallback } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useRouter, useSearchParams } from 'next/navigation';
import Image from 'next/image';
import { Dumbbell } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ClientOverviewTab } from '@/app/(main)/trainer/[clientId]/_components/client-overview-tab';
import { ClientWorkoutsTab } from '@/app/(main)/trainer/[clientId]/_components/client-workouts-tab';
import { useProfile } from '@/context/profile-context';

export default function WorkoutsPage() {
  const t = useTranslations('ClientDetail');
  const tWorkouts = useTranslations('ClientWorkouts');
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { firstName, lastName, profileImageUrl } = useProfile();

  const [userId, setUserId] = useState<string | null>(null);
  const activeTab = searchParams.get('tab') || 'overview';

  useEffect(() => {
    setUserId(localStorage.getItem('user_id'));
  }, []);

  const handleTabChange = useCallback(
    (value: string) => {
      const newParams = new URLSearchParams(searchParams.toString());
      newParams.set('tab', value);
      router.replace(`/workouts?${newParams.toString()}`, { scroll: false });
    },
    [searchParams, router],
  );

  const initials = `${firstName?.[0] ?? ''}${lastName?.[0] ?? ''}`.toUpperCase();

  if (!userId)
    return (
      <div className="container mx-auto pt-2 pb-6 px-4 lg:px-6">
        <div className="rounded-xl border bg-card p-5 mb-6 animate-pulse h-24" />
        <div className="h-10 w-48 rounded-lg bg-muted animate-pulse mb-4" />
        <div className="h-64 rounded-lg bg-muted animate-pulse" />
      </div>
    );

  return (
    <div className="container mx-auto pt-2 pb-6 px-4 lg:px-6">
      {/* Profile header */}
      <div className="rounded-xl border border-border/60 bg-card p-5 mb-6">
        <div className="flex items-center gap-5">
          <div className="relative w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xl font-normal overflow-hidden shrink-0">
            {profileImageUrl ? (
              <Image
                src={profileImageUrl}
                alt={`${firstName} ${lastName}`}
                fill
                sizes="64px"
                className="object-cover"
              />
            ) : (
              initials
            )}
          </div>
          <div>
            <h1 className="text-[20px] font-medium tracking-tight text-foreground">
              {firstName} {lastName}
            </h1>
            <p className="text-[13px] text-muted-foreground mt-0.5 flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5" />
              {tWorkouts('title')}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="overview">{t('tab_overview')}</TabsTrigger>
          <TabsTrigger value="workouts">{t('tab_workouts')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <ClientOverviewTab key={locale} clientId={userId} locale={locale} isPersonalView />
        </TabsContent>

        <TabsContent value="workouts">
          <ClientWorkoutsTab key={locale} clientId={userId} locale={locale} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
