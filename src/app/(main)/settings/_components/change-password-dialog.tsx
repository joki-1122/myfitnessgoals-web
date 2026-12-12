'use client';

import { useState, useMemo } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import type { ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { changePassword } from '@/lib/services';
import axios from 'axios';
import { Eye, EyeOff, Lock, Loader2, CheckCircle } from 'lucide-react';

type ChangePasswordFormValues = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ChangePasswordDialog({ open, onOpenChange }: ChangePasswordDialogProps) {
  const t = useTranslations('Settings');
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const formSchema = useMemo(
    () =>
      z
        .object({
          currentPassword: z.string().min(1, t('current_password_required')),
          newPassword: z
            .string()
            .min(8, t('password_too_short'))
            .regex(/[A-Z]/, t('password_missing_uppercase'))
            .regex(/[a-z]/, t('password_missing_lowercase'))
            .regex(/\d/, t('password_missing_digit'))
            .regex(/[!@#$%^&*()_+\-=\[\]{};:'",<>./?\\|]/, t('password_missing_special_char')),
          confirmPassword: z.string(),
        })
        .refine((data) => data.newPassword === data.confirmPassword, {
          message: t('passwords_dont_match'),
          path: ['confirmPassword'],
        })
        .refine((data) => data.currentPassword !== data.newPassword, {
          message: t('new_password_same_as_current'),
          path: ['newPassword'],
        }),
    [t],
  );

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const handleClose = () => {
    form.reset();
    setIsSuccess(false);
    onOpenChange(false);
  };

  async function onSubmit(values: ChangePasswordFormValues) {
    setIsLoading(true);
    try {
      await changePassword(values.currentPassword, values.newPassword, locale);
      setIsSuccess(true);
      toast.success(t('password_changed_successfully'));
    } catch (error: unknown) {
      const errorMessage = axios.isAxiosError(error)
        ? (error.response?.data?.message ?? error.response?.data?.error?.message)
        : undefined;

      // Map backend error codes to translated messages
      switch (errorMessage) {
        case 'passwords_mismatch':
        case 'invalid_current_password':
          form.setError('currentPassword', { message: t('current_password_incorrect') });
          break;
        case 'password_too_short':
          form.setError('newPassword', { message: t('password_too_short') });
          break;
        case 'password_missing_uppercase':
          form.setError('newPassword', { message: t('password_missing_uppercase') });
          break;
        case 'password_missing_lowercase':
          form.setError('newPassword', { message: t('password_missing_lowercase') });
          break;
        case 'password_missing_digit':
          form.setError('newPassword', { message: t('password_missing_digit') });
          break;
        case 'password_missing_special_char':
          form.setError('newPassword', { message: t('password_missing_special_char') });
          break;
        default:
          form.setError('root', { message: t('change_password_error') });
      }
    } finally {
      setIsLoading(false);
    }
  }

  if (isSuccess) {
    return (
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-6 space-y-4">
            <div className="p-3 rounded-full bg-success/10">
              <CheckCircle className="w-10 h-10 text-success" />
            </div>
            <div className="text-center space-y-2">
              <h3 className="text-lg font-light text-foreground">{t('password_changed_title')}</h3>
              <p className="text-sm text-muted-foreground">{t('password_changed_message')}</p>
            </div>
            <Button
              onClick={handleClose}
              variant="default"
              size="default"
              className="mt-4 rounded-full"
            >
              {t('Done')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            {t('Change Password')}
          </DialogTitle>
          <DialogDescription>{t('change_password_description')}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
            {/* Current Password */}
            <FormField
              control={form.control}
              name="currentPassword"
              render={({
                field,
              }: {
                field: ControllerRenderProps<ChangePasswordFormValues, 'currentPassword'>;
              }) => (
                <FormItem>
                  <FormLabel>{t('current_password')}</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showCurrentPassword ? 'text' : 'password'}
                        placeholder={t('enter_current_password')}
                        disabled={isLoading}
                        className="pr-10"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showCurrentPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* New Password */}
            <FormField
              control={form.control}
              name="newPassword"
              render={({
                field,
              }: {
                field: ControllerRenderProps<ChangePasswordFormValues, 'newPassword'>;
              }) => (
                <FormItem>
                  <FormLabel>{t('new_password')}</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder={t('enter_new_password')}
                        disabled={isLoading}
                        className="pr-10"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <p className="text-xs text-muted-foreground mt-1">
                    {t('password_requirements_hint')}
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Confirm Password */}
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({
                field,
              }: {
                field: ControllerRenderProps<ChangePasswordFormValues, 'confirmPassword'>;
              }) => (
                <FormItem>
                  <FormLabel>{t('confirm_new_password')}</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showConfirmPassword ? 'text' : 'password'}
                        placeholder={t('confirm_new_password_placeholder')}
                        disabled={isLoading}
                        className="pr-10"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Root Error */}
            {form.formState.errors.root && (
              <div className="p-3 rounded-lg bg-error/10 border border-error/30">
                <p className="text-sm text-error">{form.formState.errors.root.message}</p>
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
                className="flex-1 rounded-full"
              >
                {t('Cancel')}
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 rounded-full bg-primary hover:bg-primary/90"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    {t('Changing')}
                  </>
                ) : (
                  t('Change Password')
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
