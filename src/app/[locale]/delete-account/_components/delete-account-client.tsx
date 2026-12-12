'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import type { ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations, useLocale } from 'next-intl';
import { Link } from '@/i18n/routing';
import { motion, AnimatePresence } from 'framer-motion';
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
import { Label } from '@/components/ui/label';
import { login, deleteAccount } from '@/lib/services';
import { getErrorMessage } from '@/lib/errorHandler';
import {
  AlertTriangle,
  Trash2,
  Loader2,
  Check,
  CheckCircle2,
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';

type Step = 'login' | 'confirm' | 'success';

type LoginFormValues = {
  email: string;
  password: string;
};

const STEPS: Step[] = ['login', 'confirm', 'success'];

const stepTransition = {
  initial: { opacity: 0, y: 12 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] as const },
  },
  exit: { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

export function DeleteAccountClient() {
  const t = useTranslations('DeleteAccount');
  const locale = useLocale();
  const [step, setStep] = useState<Step>('login');
  const storedTokensRef = useRef(false);

  useEffect(() => {
    return () => {
      if (storedTokensRef.current) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      }
    };
  }, []);

  const handleLoginSuccess = useCallback(() => {
    setStep('confirm');
  }, []);

  const handleDeleteSuccess = useCallback(() => {
    localStorage.clear();
    storedTokensRef.current = false;
    setStep('success');
  }, []);

  const handleCancel = useCallback(() => {
    if (storedTokensRef.current) {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      storedTokensRef.current = false;
    }
    setStep('login');
  }, []);

  const currentStepIndex = STEPS.indexOf(step);

  return (
    <div className="space-y-8">
      {/* Step Indicator */}
      <div className="flex items-center justify-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`
                  relative flex items-center justify-center w-8 h-8 rounded-full text-xs font-normal transition-all duration-500
                  ${
                    i < currentStepIndex
                      ? 'bg-success/10 text-success'
                      : i === currentStepIndex
                        ? 'bg-foreground text-background shadow-subtle'
                        : 'bg-muted text-muted-foreground/50'
                  }
                `}
              >
                {i < currentStepIndex ? <Check className="w-4 h-4" /> : <span>{i + 1}</span>}
                {i === currentStepIndex && (
                  <motion.div
                    className="absolute inset-0 rounded-full ring-2 ring-foreground/20"
                    initial={{ scale: 1 }}
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                  />
                )}
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div className="w-12 sm:w-20 h-0.5 rounded-full overflow-hidden bg-muted">
                <motion.div
                  className="h-full bg-foreground rounded-full"
                  initial={{ width: '0%' }}
                  animate={{ width: i < currentStepIndex ? '100%' : '0%' }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                />
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        {step === 'login' && (
          <motion.div key="login" {...stepTransition}>
            <LoginStep
              t={t}
              locale={locale}
              storedTokensRef={storedTokensRef}
              onSuccess={handleLoginSuccess}
            />
          </motion.div>
        )}
        {step === 'confirm' && (
          <motion.div key="confirm" {...stepTransition}>
            <ConfirmStep
              t={t}
              locale={locale}
              onSuccess={handleDeleteSuccess}
              onCancel={handleCancel}
            />
          </motion.div>
        )}
        {step === 'success' && (
          <motion.div key="success" {...stepTransition}>
            <SuccessStep t={t} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Login Step ---

function LoginStep({
  t,
  locale,
  storedTokensRef,
  onSuccess,
}: {
  t: ReturnType<typeof useTranslations<'DeleteAccount'>>;
  locale: string;
  storedTokensRef: React.MutableRefObject<boolean>;
  onSuccess: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginFormValues) {
    setIsLoading(true);
    try {
      const response = await login({ email: values.email, password: values.password }, locale);
      const { auth_token, refresh_token } = response.data;
      localStorage.setItem('accessToken', auth_token);
      localStorage.setItem('refreshToken', refresh_token);
      storedTokensRef.current = true;
      onSuccess();
    } catch (error: unknown) {
      const message = getErrorMessage(error, t('login_error'));
      form.setError('root', { message });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 mb-2">
          <ShieldCheck className="w-6 h-6 text-primary" />
        </div>
        <h3 className="text-xl font-light text-foreground">{t('login_title')}</h3>
        <p className="text-sm text-muted-foreground">{t('login_description')}</p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="email"
            render={({ field }: { field: ControllerRenderProps<LoginFormValues, 'email'> }) => (
              <FormItem>
                <FormLabel className="text-foreground font-normal text-sm">
                  {t('login_email')}
                </FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 group-focus-within:text-primary transition-colors duration-200">
                      <Mail className="w-4.5 h-4.5" />
                    </div>
                    <Input
                      type="email"
                      placeholder={t('login_email_placeholder')}
                      className="h-12 pl-11 bg-muted/30 dark:bg-muted/20 border-border/60 rounded-xl focus:bg-background focus:border-primary focus:ring-primary/20 transition-all duration-200"
                      disabled={isLoading}
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="password"
            render={({ field }: { field: ControllerRenderProps<LoginFormValues, 'password'> }) => (
              <FormItem>
                <FormLabel className="text-foreground font-normal text-sm">
                  {t('login_password')}
                </FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 group-focus-within:text-primary transition-colors duration-200">
                      <Lock className="w-4.5 h-4.5" />
                    </div>
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      placeholder={t('login_password_placeholder')}
                      className="h-12 pl-11 pr-11 bg-muted/30 dark:bg-muted/20 border-border/60 rounded-xl focus:bg-background focus:border-primary focus:ring-primary/20 transition-all duration-200"
                      disabled={isLoading}
                      {...field}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground/50 hover:text-foreground transition-colors duration-200"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <EyeOff className="w-4.5 h-4.5" />
                      ) : (
                        <Eye className="w-4.5 h-4.5" />
                      )}
                    </button>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {form.formState.errors.root && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="p-3.5 rounded-xl bg-error/10 border border-error/20"
            >
              <p className="text-error text-sm font-normal">{form.formState.errors.root.message}</p>
            </motion.div>
          )}

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-subtle hover:shadow-card transition-all duration-200"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                {t('login_submitting')}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                {t('login_submit')}
                <ArrowRight className="w-4 h-4" />
              </span>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}

// --- Confirm Step ---

function ConfirmStep({
  t,
  locale,
  onSuccess,
  onCancel,
}: {
  t: ReturnType<typeof useTranslations<'DeleteAccount'>>;
  locale: string;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirmWord = t('confirm_word');
  const isConfirmValid = confirmText.toUpperCase() === confirmWord.toUpperCase();
  const canDelete = isConfirmValid && acknowledged;

  async function handleDelete() {
    if (!canDelete) return;

    setIsLoading(true);
    setError(null);
    try {
      await deleteAccount(locale);
      onSuccess();
    } catch (err: unknown) {
      const message = getErrorMessage(err, t('confirm_error'));
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-6">
      <div className="text-center space-y-2">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-error/10 mb-2">
          <AlertTriangle className="w-6 h-6 text-error" />
        </div>
        <h3 className="text-xl font-normal text-foreground">{t('confirm_title')}</h3>
      </div>

      {/* Warning Box */}
      <div className="relative rounded-xl bg-error/10 border border-error/30 p-5 overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-error rounded-l-xl" />
        <p className="text-sm font-normal text-error mb-2">{t('confirm_warning_title')}</p>
        <p className="text-sm text-error leading-relaxed">{t('confirm_warning_text')}</p>
      </div>

      {/* Acknowledgment Checkbox */}
      <label className="flex items-start gap-3.5 cursor-pointer group p-4 rounded-xl border border-border/60 hover:border-border transition-colors bg-muted/20">
        <div className="relative mt-0.5 flex-shrink-0">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            disabled={isLoading}
            className="sr-only peer"
          />
          <div
            className={`
              w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all duration-200
              ${
                acknowledged
                  ? 'bg-error border-error scale-105'
                  : 'border-muted-foreground/30 group-hover:border-muted-foreground/50'
              }
              ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}
            `}
          >
            {acknowledged && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              >
                <Check className="w-3.5 h-3.5 text-white" />
              </motion.div>
            )}
          </div>
        </div>
        <span className="text-sm text-muted-foreground leading-relaxed">
          {t('confirm_acknowledge_label')}
        </span>
      </label>

      {/* Type to Confirm */}
      <div className="space-y-2.5">
        <Label htmlFor="confirm-delete" className="text-sm font-normal">
          {t('confirm_instruction', { word: confirmWord })}
        </Label>
        <Input
          id="confirm-delete"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder={confirmWord}
          disabled={isLoading}
          className={`h-12 rounded-xl font-mono tracking-widest text-center text-lg transition-all duration-200 ${
            confirmText && !isConfirmValid
              ? 'border-error focus-visible:ring-error/30 bg-error/5'
              : confirmText && isConfirmValid
                ? 'border-success focus-visible:ring-success/30 bg-success/5'
                : 'bg-muted/30 dark:bg-muted/20 border-border/60'
          }`}
        />
      </div>

      {/* Error */}
      {error && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="p-3.5 rounded-xl bg-error/10 border border-error/30"
        >
          <p className="text-error text-sm font-normal">{error}</p>
        </motion.div>
      )}

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
          className="flex-1 h-12 rounded-full font-normal"
        >
          {t('confirm_cancel')}
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={handleDelete}
          disabled={!canDelete || isLoading}
          className="flex-1 h-12 rounded-full font-normal shadow-subtle hover:shadow-card transition-all duration-200 disabled:shadow-none"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {t('confirm_submitting')}
            </>
          ) : (
            <>
              <Trash2 className="w-4 h-4 mr-2" />
              {t('confirm_submit')}
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// --- Success Step ---

function SuccessStep({ t }: { t: ReturnType<typeof useTranslations<'DeleteAccount'>> }) {
  return (
    <div className="max-w-sm mx-auto text-center space-y-6 py-4">
      <motion.div
        className="flex justify-center"
        initial={{ scale: 0, rotate: -20 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.1 }}
      >
        <div className="relative">
          <div className="absolute inset-0 bg-success/20 rounded-full blur-xl scale-150" />
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-success/10 to-success/5 border border-success/30 flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-success" />
          </div>
        </div>
      </motion.div>
      <motion.div
        className="space-y-2"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.25, duration: 0.4 }}
      >
        <h3 className="text-xl font-light text-foreground">{t('success_title')}</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{t('success_message')}</p>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.4 }}
      >
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full text-sm font-normal h-12 px-8 bg-foreground text-background hover:bg-foreground/90 transition-all duration-200 shadow-subtle"
        >
          {t('success_home_link')}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>
    </div>
  );
}
