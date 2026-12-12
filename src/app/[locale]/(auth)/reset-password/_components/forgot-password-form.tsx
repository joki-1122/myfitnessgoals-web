'use client';

import { useState, useMemo } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { motion } from 'framer-motion';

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

type ForgotPasswordFormValues = {
  email: string;
};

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

export default function ForgotPasswordForm() {
  const t = useTranslations('ForgotPassword');
  const locale = useLocale();
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const formSchema = useMemo(
    () =>
      z.object({
        email: z.string().email(t('invalid_email')),
      }),
    [t],
  );

  const form = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
    },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    setIsLoading(true);
    try {
      const apiUrl = process.env['NEXT_PUBLIC_API_URL'];
      const fetchUrl = apiUrl
        ? `${apiUrl}/api/v1/accounts/forgot-password`
        : '/api/v1/accounts/forgot-password';

      const response = await fetch(fetchUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': locale,
        },
        body: JSON.stringify({ email: values.email }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        form.setError('root', { message: errorData.message || t('error_message') });
        return;
      }

      setSubmittedEmail(values.email);
      setIsSuccess(true);
    } catch (error) {
      form.setError('root', { message: t('error_message') });
    } finally {
      setIsLoading(false);
    }
  }

  if (isSuccess) {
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
        <div className="p-4 rounded-xl bg-muted border border-border">
          <p className="text-sm text-foreground">{t('email_sent_to')}</p>
          <p className="font-light text-foreground mt-1">{submittedEmail}</p>
        </div>
        <div className="pt-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-primary hover:underline underline-offset-4 font-light transition-colors"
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
          {/* Email Input */}
          <FormField
            control={form.control}
            name="email"
            render={({ field }) => (
              <FormItem className={undefined}>
                <FormLabel className="text-foreground font-normal">{t('email_label')}</FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <MailIcon />
                    </div>
                    <Input
                      type="email"
                      placeholder={t('email_placeholder')}
                      className="h-12 pl-12 pr-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      disabled={isLoading}
                      autoComplete="email"
                      {...field}
                    />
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
                {t('sending')}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {t('send_link')}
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
