'use client';

import { useState, useEffect, useMemo } from 'react';
import { z } from 'zod';
import { useForm, UseFormReturn } from 'react-hook-form';
import type { ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';

import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { login } from '@/lib/services';
import { takePendingInvite } from '@/lib/pending-invite';
import {
  clearSession,
  completeSignIn,
  isPhoneLoginBlocked,
  PHONE_VIEWPORT_MAX_WIDTH,
} from '@/lib/auth-session';
import { getErrorMessage } from '@/lib/errorHandler';
import { MobileAppPrompt } from './mobile-app-prompt';

type LoginFormValues = {
  email: string;
  password: string;
};

// Icons as inline SVG components for better control
const MailIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const LockIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

const EyeIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeOffIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
    <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
    <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
    <line x1="2" x2="22" y1="2" y2="22" />
  </svg>
);

const LoadingSpinner = () => (
  <svg
    className="animate-spin h-5 w-5"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    ></circle>
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    ></path>
  </svg>
);

const ArrowRightIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);

export default function LoginForm() {
  const t = useTranslations('Login');
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showMobilePrompt, setShowMobilePrompt] = useState(isPhoneLoginBlocked);

  useEffect(() => {
    const mediaQuery = window.matchMedia(
      `(max-width: ${PHONE_VIEWPORT_MAX_WIDTH}px) and (pointer: coarse)`,
    );
    const updateMobilePrompt = () => setShowMobilePrompt(isPhoneLoginBlocked());

    updateMobilePrompt();
    mediaQuery.addEventListener('change', updateMobilePrompt);
    window.addEventListener('resize', updateMobilePrompt);

    return () => {
      mediaQuery.removeEventListener('change', updateMobilePrompt);
      window.removeEventListener('resize', updateMobilePrompt);
    };
  }, []);

  const formSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t('invalid_email')),
        password: z.string().min(6, t('password_min_length')),
      }),
    [t],
  );

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const router = useRouter();

  async function onSubmit(values: { email: string; password: string }) {
    if (isPhoneLoginBlocked()) {
      setShowMobilePrompt(true);
      return;
    }

    setIsLoading(true);
    try {
      const response = await login({ email: values.email, password: values.password }, locale);
      const home = await completeSignIn(response.data, locale);
      // #356: users who opened a trainer's invite and chose "log in" go back to it.
      const pendingInvite = takePendingInvite();
      router.push(pendingInvite ? `/join/${encodeURIComponent(pendingInvite)}` : home);
    } catch (error: unknown) {
      // Clear any partially-stored tokens so a stale token isn't left in localStorage
      clearSession();
      const message = getErrorMessage(error, t('login_error'));
      form.setError('root', { message });
    } finally {
      setIsLoading(false);
    }
  }

  // Show mobile app prompt for mobile users
  if (showMobilePrompt) {
    return <MobileAppPrompt />;
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">{t('Login')}</h2>
        <p className="text-muted-foreground font-light">{t('Enter your credentials')}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {/* Email Input */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }: { field: ControllerRenderProps<LoginFormValues, 'email'> }) => (
              <FormItem>
                <FormLabel className="text-foreground font-normal">{t('Email')}</FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <MailIcon />
                    </div>
                    <Input
                      type="email"
                      placeholder={t('Enter your email')}
                      className="h-12 pl-12 pr-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      disabled={isLoading}
                      autoComplete="email"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Password Input */}
          <FormField
            control={form.control}
            name="password"
            render={({ field }: { field: ControllerRenderProps<LoginFormValues, 'password'> }) => (
              <FormItem>
                <div className="flex items-center justify-between">
                  <FormLabel className="text-foreground font-normal">{t('Password')}</FormLabel>
                  <Link
                    href="/reset-password"
                    className="text-sm text-primary hover:underline underline-offset-4 font-light transition-colors"
                  >
                    {t('Forgot password')}
                  </Link>
                </div>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <LockIcon />
                    </div>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('Enter your password')}
                      className="h-12 pl-12 pr-12 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      disabled={isLoading}
                      autoComplete="current-password"
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-200"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Error Message */}
          {form.formState.errors.root && (
            <div className="p-4 rounded-xl bg-error/10 border border-error/20">
              <p className="text-error text-sm font-normal">{form.formState.errors.root.message}</p>
            </div>
          )}

          {/* Submit Button */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300 group"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <LoadingSpinner />
                {t('Signing in')}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {t('Login')}
                <ArrowRightIcon />
              </span>
            )}
          </Button>
        </form>
      </Form>

      {/* Register Link */}
      <p className="text-center text-sm text-muted-foreground">
        {t('No account')}{' '}
        <Link
          href="/register"
          className="text-primary hover:underline underline-offset-4 font-light transition-colors"
        >
          {t('Sign up free')}
        </Link>
      </p>
    </div>
  );
}
