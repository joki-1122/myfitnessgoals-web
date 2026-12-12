'use client';

import { z } from 'zod';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Link } from '@/i18n/routing';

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

type ResetPasswordFormValues = {
  password: string;
  confirmPassword: string;
};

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

const CheckCircleIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-16 h-16"
  >
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
    <polyline points="22 4 12 14.01 9 11.01" />
  </svg>
);

export default function ResetPasswordForm() {
  const params = useParams();
  const locale = useLocale();
  const t = useTranslations('ResetPassword');
  const [isLoading, setIsLoading] = useState(false);
  const [resetSuccessful, setResetSuccessful] = useState(false);
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const formSchema = useMemo(
    () =>
      z
        .object({
          password: z
            .string()
            .min(8, t('password_too_short'))
            .regex(/[A-Z]/, t('password_missing_uppercase'))
            .regex(/[a-z]/, t('password_missing_lowercase'))
            .regex(/\d/, t('password_missing_digit'))
            .regex(/[!@#$%^&*()_+\-=\[\]{};:'",<>./?\\|]/, t('password_missing_special_char')),
          confirmPassword: z.string(),
        })
        .refine((data) => data.password === data.confirmPassword, {
          message: t('passwords_dont_match'),
          path: ['confirmPassword'],
        }),
    [t],
  );

  const form = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: ResetPasswordFormValues) {
    setIsLoading(true);
    setTokenError(null);
    try {
      const apiUrl = process.env['NEXT_PUBLIC_API_URL'];
      const fetchUrl = apiUrl
        ? `${apiUrl}/api/v1/accounts/reset-password`
        : '/api/v1/accounts/reset-password';

      const response = await fetch(fetchUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': locale,
        },
        body: JSON.stringify({
          new_password: values.password,
          reset_token: params.token,
        }),
      });

      if (!response.ok) {
        // Handle 500 server errors
        if (response.status >= 500) {
          form.setError('root', { message: t('server_error') });
          return;
        }

        let errorData;
        try {
          errorData = await response.json();
        } catch {
          form.setError('root', { message: t('error_message') });
          return;
        }

        const errorCode = errorData.code || errorData.error_code || '';
        const errorMessage = errorData.message || t('error_message');

        // Check if it's a token-related error (400/401/404 with token message)
        if (
          response.status === 400 ||
          response.status === 401 ||
          response.status === 404 ||
          errorCode === 'invalid_reset_token' ||
          errorCode === 'token_expired' ||
          errorMessage.toLowerCase().includes('token') ||
          errorMessage.toLowerCase().includes('expired')
        ) {
          setTokenError(errorMessage);
        } else {
          form.setError('root', { message: errorMessage });
        }
        return;
      }

      setResetSuccessful(true);
    } catch (error) {
      form.setError('root', { message: t('error_message') });
    } finally {
      setIsLoading(false);
    }
  }

  if (resetSuccessful) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6 text-center"
      >
        <div className="flex justify-center">
          <div className="p-4 rounded-full bg-success/10 text-success">
            <CheckCircleIcon />
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-light text-foreground">{t('success_title')}</h2>
          <p className="text-muted-foreground">{t('success_message')}</p>
        </div>
        <div className="pt-4">
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300"
          >
            {t('go_to_login')}
            <ArrowRightIcon />
          </Link>
        </div>
      </motion.div>
    );
  }

  // Token expired or invalid error state
  if (tokenError) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6 text-center"
      >
        <div className="flex justify-center">
          <div className="p-4 rounded-full bg-error/10 text-error">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-16 h-16"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
        </div>
        <div className="space-y-2">
          <h2 className="text-3xl font-light text-foreground">{t('token_error_title')}</h2>
          <p className="text-muted-foreground">{tokenError}</p>
        </div>
        <div className="p-4 rounded-xl bg-warning/10 border border-warning/20">
          <p className="text-sm text-warning">{t('token_error_hint')}</p>
        </div>
        <div className="pt-4 space-y-3">
          <Link
            href="/reset-password"
            className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300"
          >
            {t('request_new_link')}
            <ArrowRightIcon />
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center justify-center gap-2 w-full text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            {t('back_to_login')}
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-3xl font-light tracking-tight text-foreground">{t('title')}</h2>
        <p className="text-muted-foreground">{t('description')}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          {/* Password Input */}
          <FormField
            control={form.control}
            name="password"
            render={({ field }) => (
              <FormItem className={undefined}>
                <FormLabel className="text-foreground font-normal">
                  {t('new_password_label')}
                </FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <LockIcon />
                    </div>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('new_password_placeholder')}
                      className="h-12 pl-12 pr-12 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      disabled={isLoading}
                      autoComplete="new-password"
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
                <p className="text-xs text-muted-foreground mt-1">{t('password_requirements')}</p>
                <FormMessage className={undefined} />
              </FormItem>
            )}
          />

          {/* Confirm Password Input */}
          <FormField
            control={form.control}
            name="confirmPassword"
            render={({ field }) => (
              <FormItem className={undefined}>
                <FormLabel className="text-foreground font-normal">
                  {t('confirm_password_label')}
                </FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <LockIcon />
                    </div>
                    <Input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder={t('confirm_password_placeholder')}
                      className="h-12 pl-12 pr-12 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      disabled={isLoading}
                      autoComplete="new-password"
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors duration-200"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
                    </button>
                  </div>
                </FormControl>
                <FormMessage className={undefined} />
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
            variant={undefined}
            size={undefined}
            className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-300 group"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <LoadingSpinner />
                {t('resetting')}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {t('reset_password')}
                <ArrowRightIcon />
              </span>
            )}
          </Button>
        </form>
      </Form>

      {/* Back to Login Link */}
      <div className="text-center">
        <Link
          href="/login"
          className="text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          {t('back_to_login')}
        </Link>
      </div>
    </div>
  );
}
