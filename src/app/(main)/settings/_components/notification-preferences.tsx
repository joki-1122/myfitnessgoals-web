'use client';

import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Bell, Loader2, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { getToastErrorMessage } from '@/lib/errorHandler';
import {
  getNotificationPreferences,
  updateNotificationPreferences,
  type NotificationPreference,
  type NotificationPreferenceType,
} from '@/lib/services';

const LABEL_KEYS: Record<NotificationPreferenceType, { label: string; description: string }> = {
  client_workout_completed: {
    label: 'notif_client_workout_completed',
    description: 'notif_client_workout_completed_desc',
  },
  client_missed_session: {
    label: 'notif_client_missed_session',
    description: 'notif_client_missed_session_desc',
  },
  inactive_clients_summary: {
    label: 'notif_inactive_clients_summary',
    description: 'notif_inactive_clients_summary_desc',
  },
  plan_updated: { label: 'notif_plan_updated', description: 'notif_plan_updated_desc' },
  contract_ending: { label: 'notif_contract_ending', description: 'notif_contract_ending_desc' },
};

/**
 * Per-type switches for the mobile push notifications the backend sends.
 * The list (and its order) comes from the API, so each role only sees the
 * types that apply to it.
 */
export function NotificationPreferences() {
  const t = useTranslations('Settings');
  const locale = useLocale();
  const [preferences, setPreferences] = useState<NotificationPreference[] | null>(null);
  const [savingType, setSavingType] = useState<NotificationPreferenceType | null>(null);

  useEffect(() => {
    let cancelled = false;
    getNotificationPreferences(locale)
      .then((res) => {
        if (!cancelled) setPreferences(res.data);
      })
      .catch((error) => {
        if (!cancelled) {
          setPreferences([]);
          toast.error(getToastErrorMessage(error));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const handleToggle = async (type: NotificationPreferenceType, enabled: boolean) => {
    const previous = preferences;
    setPreferences((current) =>
      current ? current.map((p) => (p.type === type ? { ...p, enabled } : p)) : current,
    );
    setSavingType(type);
    try {
      const res = await updateNotificationPreferences([{ type, enabled }], locale);
      setPreferences(res.data);
    } catch (error) {
      setPreferences(previous);
      toast.error(getToastErrorMessage(error));
    } finally {
      setSavingType(null);
    }
  };

  return (
    <div className="rounded-xl bg-card border border-border/60 p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-secondary">
          <Bell className="w-5 h-5 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-[15px] font-medium text-foreground">{t('Push Notifications')}</h2>
          <p className="text-sm text-muted-foreground">{t('notif_section_description')}</p>
        </div>
      </div>

      {preferences === null ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="space-y-3">
          {preferences.map((preference) => {
            const keys = LABEL_KEYS[preference.type];
            if (!keys) return null;
            const id = `notif-${preference.type}`;
            return (
              <div
                key={preference.type}
                className="flex items-center justify-between gap-4 p-4 rounded-lg bg-secondary/40"
              >
                <div className="min-w-0">
                  <Label htmlFor={id} className="text-sm font-medium text-foreground">
                    {t(keys.label)}
                  </Label>
                  <p className="text-sm text-muted-foreground">{t(keys.description)}</p>
                </div>
                <Switch
                  id={id}
                  checked={preference.enabled}
                  disabled={savingType !== null}
                  onCheckedChange={(checked) => handleToggle(preference.type, checked)}
                />
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
        <Smartphone className="h-3.5 w-3.5 mt-0.5 shrink-0" />
        <p>{t('notif_mobile_only_hint')}</p>
      </div>
    </div>
  );
}
