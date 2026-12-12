'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import AccountForm from './_components/account-form';
import { ChangePasswordDialog } from './_components/change-password-dialog';
import { DeleteAccountDialog } from './_components/delete-account-dialog';
import { ProfilePictureUpload } from './_components/profile-picture-upload';
import { ImportWorkoutsDialog } from './_components/import-workouts-dialog';
import { NotificationPreferences } from './_components/notification-preferences';
import {
  Settings,
  User,
  Bell,
  Shield,
  Palette,
  Globe,
  HelpCircle,
  ChevronRight,
  Construction,
  Database,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { AppLanguagePicker } from '@/components/app-language-picker';
import AppThemeModePicker from '@/components/app-theme-mode-picker';
import { Badge } from '@/components/ui/badge';
import { useProfile } from '@/context/profile-context';
import Image from 'next/image';

const isDev = process.env.NODE_ENV === 'development';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: 'easeOut' as const },
  },
};

type SettingsSection = 'account' | 'notifications' | 'appearance' | 'security' | 'data';

export default function SettingsPage() {
  const t = useTranslations('Settings');
  const { firstName, lastName, profileImageUrl, accountType } = useProfile();
  const [activeSection, setActiveSection] = useState<SettingsSection>('account');
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isDeleteAccountOpen, setIsDeleteAccountOpen] = useState(false);
  const [isImportWorkoutsOpen, setIsImportWorkoutsOpen] = useState(false);

  const getInitials = () => {
    const first = firstName?.charAt(0) || '';
    const last = lastName?.charAt(0) || '';
    return `${first}${last}`.toUpperCase();
  };

  const allSettingsSections = [
    {
      id: 'account' as const,
      icon: User,
      label: t('Account'),
      description: t('account_description'),
      implemented: true,
    },
    {
      id: 'data' as const,
      icon: Database,
      label: t('Data'),
      description: t('data_description'),
      implemented: true,
    },
    {
      id: 'notifications' as const,
      icon: Bell,
      label: t('Notifications'),
      description: t('notifications_description'),
      implemented: true,
    },
    {
      id: 'appearance' as const,
      icon: Palette,
      label: t('Appearance'),
      description: t('appearance_description'),
      implemented: true,
    },
    {
      id: 'security' as const,
      icon: Shield,
      label: t('Security'),
      description: t('security_description'),
      implemented: true,
    },
  ];

  // In production, only show implemented sections
  const settingsSections = isDev
    ? allSettingsSections
    : allSettingsSections.filter((s) => s.implemented);

  return (
    <div className="min-h-full bg-background">
      {/* Background Decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute bottom-40 -left-20 w-40 h-40 bg-primary/5 rounded-full blur-2xl" />
      </div>

      <motion.div
        className="relative z-10 container mx-auto pt-2 pb-8 px-4 lg:px-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Header Section */}
        <motion.div variants={itemVariants} className="mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-secondary">
              <Settings className="w-5 h-5 text-muted-foreground" />
            </div>
            <h1 className="text-[20px] font-medium text-foreground tracking-tight leading-tight">
              {t('Settings')}
            </h1>
          </div>
          <p className="text-muted-foreground text-sm max-w-2xl ml-[44px]">
            {t('settings_description')}
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-4 gap-6">
          {/* Sidebar Navigation */}
          <motion.div variants={itemVariants} className="lg:col-span-1">
            <div className="rounded-xl bg-card border border-border/60 p-4 sticky top-4">
              {/* User Card */}
              <div className="flex items-center gap-3 p-3 mb-4 rounded-lg bg-secondary/40">
                <div className="relative w-12 h-12 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-normal overflow-hidden">
                  {profileImageUrl ? (
                    <Image
                      src={profileImageUrl}
                      alt="Profile"
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    getInitials()
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {firstName} {lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {accountType === 'athlete' ? t('Athlete') : t('Trainer')}
                  </p>
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1">
                {settingsSections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2 rounded-lg
                      transition-colors
                      ${
                        activeSection === section.id
                          ? 'bg-secondary text-foreground'
                          : 'text-muted-foreground hover:text-foreground hover:bg-secondary/40'
                      }
                      ${!section.implemented ? 'opacity-60' : ''}
                    `}
                  >
                    <section.icon className="w-4 h-4 flex-shrink-0" />
                    <span className="text-sm font-medium flex-1 text-left">{section.label}</span>
                    {!section.implemented && isDev && (
                      <Badge
                        variant="outline"
                        className="text-[11px] px-1.5 py-0 h-5 bg-warning/10 text-warning border-warning/30"
                      >
                        WIP
                      </Badge>
                    )}
                  </button>
                ))}
              </nav>

              {/* Help Link */}
              {isDev && (
                <div className="mt-6 pt-4 border-t border-border/60">
                  <button
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground opacity-60"
                    disabled
                  >
                    <HelpCircle className="w-4 h-4" />
                    <span className="text-sm font-medium flex-1 text-left">
                      {t('Help & Support')}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[11px] px-1.5 py-0 h-5 bg-warning/10 text-warning border-warning/30"
                    >
                      WIP
                    </Badge>
                  </button>
                </div>
              )}
            </div>
          </motion.div>

          {/* Main Content */}
          <motion.div variants={itemVariants} className="lg:col-span-3 space-y-6">
            {/* Account Section */}
            {activeSection === 'account' && (
              <div className="space-y-6">
                {/* Account Information */}
                <div className="rounded-xl bg-card border border-border/60 p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-secondary">
                      <User className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h2 className="text-[15px] font-medium text-foreground">
                        {t('Account Information')}
                      </h2>
                      <p className="text-sm text-muted-foreground">{t('account_description')}</p>
                    </div>
                  </div>

                  <div className="mb-6 pb-6 border-b border-border/60">
                    <ProfilePictureUpload />
                  </div>

                  <AccountForm />
                </div>
              </div>
            )}

            {/* Data Section */}
            {activeSection === 'data' && (
              <div className="space-y-6">
                <div className="rounded-xl bg-card border border-border/60 p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-secondary">
                      <Database className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h2 className="text-[15px] font-medium text-foreground">{t('Data')}</h2>
                      <p className="text-sm text-muted-foreground">{t('data_description')}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <button
                      onClick={() => setIsImportWorkoutsOpen(true)}
                      className="w-full flex items-center justify-between p-4 rounded-lg bg-secondary/40 hover:bg-secondary/60 transition-colors cursor-pointer group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-secondary">
                          <Upload className="w-4 h-4 text-muted-foreground" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {t('Import Workouts')}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('import_workouts_desc')}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Notifications Section */}
            {activeSection === 'notifications' && <NotificationPreferences />}

            {/* Appearance Section */}
            {activeSection === 'appearance' && (
              <div className="rounded-xl bg-card border border-border/60 p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 rounded-lg bg-secondary">
                    <Palette className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h2 className="text-[15px] font-medium text-foreground">{t('Appearance')}</h2>
                    <p className="text-sm text-muted-foreground">{t('appearance_description')}</p>
                  </div>
                </div>

                <div className="space-y-6">
                  {/* Theme Selection */}
                  <div className="p-4 rounded-lg bg-secondary/40">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-foreground">{t('Theme')}</p>
                        <p className="text-xs text-muted-foreground">{t('theme_description')}</p>
                      </div>
                      <AppThemeModePicker className="scale-110" />
                    </div>
                  </div>

                  {/* Language Selection */}
                  <div className="p-4 rounded-lg bg-secondary/40">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Globe className="w-5 h-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">{t('Language')}</p>
                          <p className="text-xs text-muted-foreground">
                            {t('language_description')}
                          </p>
                        </div>
                      </div>
                      <AppLanguagePicker />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Security Section */}
            {activeSection === 'security' && (
              <div className="space-y-6">
                <div className="rounded-xl bg-card border border-border/60 p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 rounded-lg bg-secondary">
                      <Shield className="w-5 h-5 text-muted-foreground" />
                    </div>
                    <div>
                      <h2 className="text-[15px] font-medium text-foreground">{t('Security')}</h2>
                      <p className="text-sm text-muted-foreground">{t('security_description')}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <button
                      onClick={() => setIsChangePasswordOpen(true)}
                      className="w-full flex items-center justify-between p-4 rounded-lg bg-secondary/40 hover:bg-secondary/60 transition-colors cursor-pointer group text-left"
                    >
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {t('Change Password')}
                        </p>
                        <p className="text-xs text-muted-foreground">{t('change_password_desc')}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground" />
                    </button>

                    {isDev && (
                      <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/40 opacity-60">
                        <div className="flex items-center gap-3">
                          <div>
                            <p className="text-sm font-medium text-foreground">
                              {t('Two-Factor Authentication')}
                            </p>
                            <p className="text-xs text-muted-foreground">{t('two_factor_desc')}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="text-[11px] px-1.5 py-0 h-5 bg-warning/10 text-warning border-warning/30"
                          >
                            WIP
                          </Badge>
                          <Switch disabled defaultChecked={false} />
                        </div>
                      </div>
                    )}

                    {isDev && (
                      <div className="flex items-center justify-between p-4 rounded-lg bg-secondary/40 opacity-60">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {t('Active Sessions')}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {t('active_sessions_desc')}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            variant="outline"
                            className="text-[11px] px-1.5 py-0 h-5 bg-warning/10 text-warning border-warning/30"
                          >
                            WIP
                          </Badge>
                          <ChevronRight className="w-5 h-5 text-muted-foreground" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Danger Zone */}
                <div className="rounded-xl border border-error/30 p-6">
                  <h3 className="text-[15px] font-medium text-error mb-4">{t('Danger Zone')}</h3>
                  <div className="flex items-center justify-between p-4 rounded-lg bg-error/10">
                    <div>
                      <p className="text-sm font-medium text-foreground">{t('Delete Account')}</p>
                      <p className="text-xs text-muted-foreground">{t('delete_account_desc')}</p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setIsDeleteAccountOpen(true)}
                    >
                      {t('Delete')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </motion.div>

      {/* Change Password Dialog */}
      <ChangePasswordDialog open={isChangePasswordOpen} onOpenChange={setIsChangePasswordOpen} />

      {/* Delete Account Dialog */}
      <DeleteAccountDialog open={isDeleteAccountOpen} onOpenChange={setIsDeleteAccountOpen} />

      {/* Import Workouts Dialog */}
      <ImportWorkoutsDialog open={isImportWorkoutsOpen} onOpenChange={setIsImportWorkoutsOpen} />
    </div>
  );
}
