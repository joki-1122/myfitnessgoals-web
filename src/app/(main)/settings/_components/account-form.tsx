'use client';

import { z } from 'zod';
import { useForm } from 'react-hook-form';
import type { ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { getToastErrorMessage } from '@/lib/errorHandler';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getProfile, getClientProfile, updateProfile } from '@/lib/services';
import { getAccountType } from '@/lib/account-utils';
import { apiDateToInputDate, inputDateToApiDate } from '@/lib/date-utils';

const formSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  sex: z.enum(['M', 'F', 'O'], { required_error: 'Please select a gender' }),
  date_of_birth: z
    .string()
    .min(1, 'Date of birth is required')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format')
    .refine(
      (date) => {
        const birthDate = new Date(date);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        const monthDiff = today.getMonth() - birthDate.getMonth();
        const dayDiff = today.getDate() - birthDate.getDate();

        // Calculate exact age
        const exactAge = age - (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? 1 : 0);

        return exactAge >= 16;
      },
      { message: 'You must be at least 16 years old' },
    ),
});

type AccountFormValues = z.infer<typeof formSchema>;

export default function AccountForm() {
  const locale = useLocale();
  const t = useTranslations('Settings');
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      sex: 'M',
      date_of_birth: '',
    },
  });

  // Load user data from localStorage on component mount
  useEffect(() => {
    const loadUserData = async () => {
      try {
        // Try to fetch fresh data from API
        const accountType = getAccountType();
        const response =
          accountType === 'athlete' ? await getClientProfile(locale) : await getProfile(locale);
        const userData = response.data;

        form.reset({
          first_name: userData.first_name || '',
          last_name: userData.last_name || '',
          sex: userData.sex || 'M',
          date_of_birth: apiDateToInputDate(userData.date_of_birth || ''),
        });
      } catch (error) {
        // Fallback to localStorage if API fails
        const firstName = localStorage.getItem('first_name') || '';
        const lastName = localStorage.getItem('last_name') || '';
        const sex = (localStorage.getItem('sex') as 'M' | 'F' | 'O') || 'M';
        const dateOfBirth = localStorage.getItem('date_of_birth') || '';

        form.reset({
          first_name: firstName,
          last_name: lastName,
          sex: sex,
          date_of_birth: apiDateToInputDate(dateOfBirth),
        });
      } finally {
        setIsFetching(false);
      }
    };

    loadUserData();
  }, [locale, form]);

  async function onSubmit(values: AccountFormValues) {
    setIsLoading(true);
    try {
      const dateOfBirth = values.date_of_birth.trim();
      const payload = {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        sex: values.sex,
        date_of_birth: inputDateToApiDate(dateOfBirth),
      };

      await updateProfile(payload, locale);

      // Update localStorage with new values
      localStorage.setItem('first_name', values.first_name);
      localStorage.setItem('last_name', values.last_name);
      localStorage.setItem('sex', values.sex);
      localStorage.setItem('date_of_birth', dateOfBirth);

      toast.success(t('Profile updated successfully'));
    } catch (error: unknown) {
      toast.error(getToastErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  if (isFetching) {
    return <div className="p-6">{t('Loading')}</div>;
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        {/* First Name + Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="first_name"
            render={({
              field,
            }: {
              field: ControllerRenderProps<AccountFormValues, 'first_name'>;
            }) => (
              <FormItem>
                <FormLabel>{t('First Name')}</FormLabel>
                <FormControl>
                  <Input type="text" placeholder={t('Enter your first name')} {...field} disabled />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="last_name"
            render={({
              field,
            }: {
              field: ControllerRenderProps<AccountFormValues, 'last_name'>;
            }) => (
              <FormItem>
                <FormLabel>{t('Last Name')}</FormLabel>
                <FormControl>
                  <Input type="text" placeholder={t('Enter your last name')} {...field} disabled />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Gender + Date of Birth */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="sex"
            render={({ field }: { field: ControllerRenderProps<AccountFormValues, 'sex'> }) => (
              <FormItem>
                <FormLabel>{t('Gender')}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('Select gender')}>
                        {field.value === 'M'
                          ? t('Male')
                          : field.value === 'F'
                            ? t('Female')
                            : field.value === 'O'
                              ? t('Other')
                              : t('Select gender')}
                      </SelectValue>
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="M">{t('Male')}</SelectItem>
                    <SelectItem value="F">{t('Female')}</SelectItem>
                    <SelectItem value="O">{t('Other')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="date_of_birth"
            render={({
              field,
            }: {
              field: ControllerRenderProps<AccountFormValues, 'date_of_birth'>;
            }) => (
              <FormItem>
                <FormLabel>{t('Date of Birth')}</FormLabel>
                <FormControl>
                  <Input type="date" autoComplete="bday" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Submit Button */}
        <Button type="submit" className="rounded-full" disabled={isLoading}>
          {isLoading ? t('Saving') : t('Save Changes')}
        </Button>
      </form>
    </Form>
  );
}
