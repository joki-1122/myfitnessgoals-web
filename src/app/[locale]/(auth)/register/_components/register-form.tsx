'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { z } from 'zod';
import { useForm, ControllerRenderProps } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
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
import { Checkbox } from '@/components/ui/checkbox';
import { useTranslations } from 'next-intl';
import { useLocale } from 'next-intl';
import { lookupInvite, register, registerTrainer, type InviteInfo } from '@/lib/services';
import {
  clearSession,
  completeSignIn,
  isPhoneLoginBlocked,
  type AuthTokens,
} from '@/lib/auth-session';
import { getErrorMessage, getFieldErrors } from '@/lib/errorHandler';
import { useKeepFocusedFieldVisible } from '@/hooks/use-keep-focused-field-visible';

// Sex value mapping for API
const SEX_MAP: Record<string, string> = { male: 'M', female: 'F' };

const COUNTRIES = [
  { code: 'AF', name: 'Afghanistan' },
  { code: 'AL', name: 'Albania' },
  { code: 'DZ', name: 'Algeria' },
  { code: 'AR', name: 'Argentina' },
  { code: 'AM', name: 'Armenia' },
  { code: 'AU', name: 'Australia' },
  { code: 'AT', name: 'Austria' },
  { code: 'AZ', name: 'Azerbaijan' },
  { code: 'BH', name: 'Bahrain' },
  { code: 'BD', name: 'Bangladesh' },
  { code: 'BY', name: 'Belarus' },
  { code: 'BE', name: 'Belgium' },
  { code: 'BA', name: 'Bosnia and Herzegovina' },
  { code: 'BR', name: 'Brazil' },
  { code: 'BG', name: 'Bulgaria' },
  { code: 'CA', name: 'Canada' },
  { code: 'CL', name: 'Chile' },
  { code: 'CN', name: 'China' },
  { code: 'CO', name: 'Colombia' },
  { code: 'HR', name: 'Croatia' },
  { code: 'CY', name: 'Cyprus' },
  { code: 'CZ', name: 'Czech Republic' },
  { code: 'DK', name: 'Denmark' },
  { code: 'EG', name: 'Egypt' },
  { code: 'EE', name: 'Estonia' },
  { code: 'FI', name: 'Finland' },
  { code: 'FR', name: 'France' },
  { code: 'GE', name: 'Georgia' },
  { code: 'DE', name: 'Germany' },
  { code: 'GH', name: 'Ghana' },
  { code: 'GR', name: 'Greece' },
  { code: 'HU', name: 'Hungary' },
  { code: 'IN', name: 'India' },
  { code: 'ID', name: 'Indonesia' },
  { code: 'IR', name: 'Iran' },
  { code: 'IQ', name: 'Iraq' },
  { code: 'IE', name: 'Ireland' },
  { code: 'IL', name: 'Israel' },
  { code: 'IT', name: 'Italy' },
  { code: 'JP', name: 'Japan' },
  { code: 'JO', name: 'Jordan' },
  { code: 'KZ', name: 'Kazakhstan' },
  { code: 'KE', name: 'Kenya' },
  { code: 'KW', name: 'Kuwait' },
  { code: 'LV', name: 'Latvia' },
  { code: 'LB', name: 'Lebanon' },
  { code: 'LT', name: 'Lithuania' },
  { code: 'LU', name: 'Luxembourg' },
  { code: 'MY', name: 'Malaysia' },
  { code: 'MT', name: 'Malta' },
  { code: 'MX', name: 'Mexico' },
  { code: 'MD', name: 'Moldova' },
  { code: 'ME', name: 'Montenegro' },
  { code: 'MA', name: 'Morocco' },
  { code: 'NL', name: 'Netherlands' },
  { code: 'NZ', name: 'New Zealand' },
  { code: 'NG', name: 'Nigeria' },
  { code: 'MK', name: 'North Macedonia' },
  { code: 'NO', name: 'Norway' },
  { code: 'OM', name: 'Oman' },
  { code: 'PK', name: 'Pakistan' },
  { code: 'PE', name: 'Peru' },
  { code: 'PH', name: 'Philippines' },
  { code: 'PL', name: 'Poland' },
  { code: 'PT', name: 'Portugal' },
  { code: 'QA', name: 'Qatar' },
  { code: 'RO', name: 'Romania' },
  { code: 'RU', name: 'Russia' },
  { code: 'SA', name: 'Saudi Arabia' },
  { code: 'RS', name: 'Serbia' },
  { code: 'SG', name: 'Singapore' },
  { code: 'SK', name: 'Slovakia' },
  { code: 'SI', name: 'Slovenia' },
  { code: 'ZA', name: 'South Africa' },
  { code: 'KR', name: 'South Korea' },
  { code: 'ES', name: 'Spain' },
  { code: 'SE', name: 'Sweden' },
  { code: 'CH', name: 'Switzerland' },
  { code: 'TW', name: 'Taiwan' },
  { code: 'TH', name: 'Thailand' },
  { code: 'TN', name: 'Tunisia' },
  { code: 'TR', name: 'Turkey' },
  { code: 'UA', name: 'Ukraine' },
  { code: 'AE', name: 'United Arab Emirates' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'US', name: 'United States' },
  { code: 'UY', name: 'Uruguay' },
  { code: 'UZ', name: 'Uzbekistan' },
  { code: 'VE', name: 'Venezuela' },
  { code: 'VN', name: 'Vietnam' },
];

// Maps IANA timezone → ISO 3166-1 alpha-2 country code
const TIMEZONE_COUNTRY_MAP: Record<string, string> = {
  'Europe/Zagreb': 'HR',
  'Europe/London': 'GB',
  'Europe/Berlin': 'DE',
  'Europe/Paris': 'FR',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Brussels': 'BE',
  'Europe/Vienna': 'AT',
  'Europe/Warsaw': 'PL',
  'Europe/Bratislava': 'SK',
  'Europe/Prague': 'CZ',
  'Europe/Budapest': 'HU',
  'Europe/Bucharest': 'RO',
  'Europe/Sofia': 'BG',
  'Europe/Helsinki': 'FI',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Dublin': 'IE',
  'Europe/Lisbon': 'PT',
  'Europe/Athens': 'GR',
  'Europe/Belgrade': 'RS',
  'Europe/Ljubljana': 'SI',
  'Europe/Sarajevo': 'BA',
  'Europe/Podgorica': 'ME',
  'Europe/Skopje': 'MK',
  'Europe/Tirane': 'AL',
  'Europe/Tallinn': 'EE',
  'Europe/Riga': 'LV',
  'Europe/Vilnius': 'LT',
  'Europe/Luxembourg': 'LU',
  'Europe/Valletta': 'MT',
  'Europe/Nicosia': 'CY',
  'Europe/Kiev': 'UA',
  'Europe/Kyiv': 'UA',
  'Europe/Minsk': 'BY',
  'Europe/Moscow': 'RU',
  'Europe/Istanbul': 'TR',
  'Europe/Zurich': 'CH',
  'Europe/Chisinau': 'MD',
  'America/New_York': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Los_Angeles': 'US',
  'America/Phoenix': 'US',
  'America/Anchorage': 'US',
  'America/Honolulu': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Montreal': 'CA',
  'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR',
  'America/Argentina/Buenos_Aires': 'AR',
  'America/Bogota': 'CO',
  'America/Lima': 'PE',
  'America/Santiago': 'CL',
  'America/Caracas': 'VE',
  'America/Montevideo': 'UY',
  'Asia/Tokyo': 'JP',
  'Asia/Shanghai': 'CN',
  'Asia/Singapore': 'SG',
  'Asia/Seoul': 'KR',
  'Asia/Taipei': 'TW',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Karachi': 'PK',
  'Asia/Dhaka': 'BD',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Kuwait': 'KW',
  'Asia/Qatar': 'QA',
  'Asia/Bahrain': 'BH',
  'Asia/Muscat': 'OM',
  'Asia/Beirut': 'LB',
  'Asia/Amman': 'JO',
  'Asia/Jerusalem': 'IL',
  'Asia/Tel_Aviv': 'IL',
  'Asia/Baku': 'AZ',
  'Asia/Tbilisi': 'GE',
  'Asia/Yerevan': 'AM',
  'Asia/Tashkent': 'UZ',
  'Asia/Almaty': 'KZ',
  'Asia/Tehran': 'IR',
  'Asia/Baghdad': 'IQ',
  'Asia/Kuala_Lumpur': 'MY',
  'Asia/Ho_Chi_Minh': 'VN',
  'Asia/Nicosia': 'CY',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Australia/Brisbane': 'AU',
  'Australia/Perth': 'AU',
  'Pacific/Auckland': 'NZ',
  'Africa/Cairo': 'EG',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
  'Africa/Casablanca': 'MA',
  'Africa/Tunis': 'TN',
  'Africa/Accra': 'GH',
};

function getFlagEmoji(countryCode: string): string {
  return countryCode
    .toUpperCase()
    .split('')
    .map((c) => String.fromCodePoint(c.charCodeAt(0) + 127397))
    .join('');
}

type RegisterT = (key: string) => string;

// Form validation schema - password requires: min 8 chars, uppercase, lowercase, digit, special char.
// Built per language so every message follows the selected locale (#200).
export const buildRegisterSchema = (t: RegisterT) =>
  z
    .object({
      account_type: z.enum(['trainer', 'athlete'], {
        errorMap: () => ({ message: t('error_account_type_required') }),
      }),
      email: z.string().email(t('error_email_invalid')),
      password: z
        .string()
        .min(8, t('error_password_min'))
        .regex(/[A-Z]/, t('error_password_uppercase'))
        .regex(/[a-z]/, t('error_password_lowercase'))
        .regex(/\d/, t('error_password_digit'))
        .regex(/[!@#$%^&*()_+\-=\[\]{};:'",<>./?\\|]/, t('error_password_special')),
      confirm_password: z.string().min(1, t('confirm_password_required')),
      first_name: z.string().min(2, t('error_first_name_min')),
      last_name: z.string().min(2, t('error_last_name_min')),
      sex: z.enum(['male', 'female'], {
        errorMap: () => ({ message: t('error_gender_required') }),
      }),
      date_of_birth: z
        .string()
        .min(1, t('error_date_of_birth_required'))
        .refine((date) => {
          const birthDate = new Date(date);
          const today = new Date();
          const age = today.getFullYear() - birthDate.getFullYear();
          return age >= 16;
        }, t('error_min_age')),
      weight_kg: z.string().optional(),
      height_cm: z.string().optional(),
      country: z.string().optional(),
      referral_code: z.string().optional(),
      invite_code: z.string().optional(),
      terms_accepted: z.boolean().refine((val) => val === true, t('error_terms_required')),
      privacy_accepted: z.boolean().refine((val) => val === true, t('error_privacy_required')),
      health_data_consent: z
        .boolean()
        .refine((val) => val === true, t('error_health_data_required')),
    })
    .refine((data) => data.password === data.confirm_password, {
      message: t('passwords_dont_match'),
      path: ['confirm_password'],
    });

type RegisterFormValues = z.infer<ReturnType<typeof buildRegisterSchema>>;

// Icons
const DumbbellIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-8 h-8"
  >
    <path d="M6.5 6.5a2 2 0 0 0-3 0l-1 9a2 2 0 0 0 3 0l1-9Z" />
    <path d="M17.5 6.5a2 2 0 0 1 3 0l1 9a2 2 0 0 1-3 0l-1-9Z" />
    <path d="M7 15h10" />
    <path d="M7 9h10" />
  </svg>
);

const ClipboardIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-8 h-8"
  >
    <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <path d="M12 11h4" />
    <path d="M12 16h4" />
    <path d="M8 11h.01" />
    <path d="M8 16h.01" />
  </svg>
);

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

const UserIcon = () => (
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
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const CalendarIcon = () => (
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
    <path d="M8 2v4" />
    <path d="M16 2v4" />
    <rect width="18" height="18" x="3" y="4" rx="2" />
    <path d="M3 10h18" />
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

const ArrowLeftIcon = () => (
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
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);

const CheckIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-5 h-5"
  >
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

const SparkleIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="w-6 h-6"
  >
    <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
  </svg>
);

const TOTAL_STEPS = 4;

export default function RegisterForm() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations('Register');

  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  useKeepFocusedFieldVisible(formRef);

  const formSchema = useMemo(() => buildRegisterSchema(t), [t]);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      account_type: undefined,
      email: '',
      password: '',
      confirm_password: '',
      first_name: '',
      last_name: '',
      sex: undefined,
      date_of_birth: '',
      weight_kg: '',
      height_cm: '',
      country: 'HR',
      referral_code: '',
      invite_code: '',
      terms_accepted: false,
      privacy_accepted: false,
      health_data_consent: false,
    },
    mode: 'onChange',
  });

  const watchAccountType = form.watch('account_type');

  // #356: /register?invite=CODE comes from a trainer's invite link.
  const [inviter, setInviter] = useState<InviteInfo | null>(null);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get('invite')?.trim();
    if (!code) return;
    form.setValue('invite_code', code);
    form.setValue('account_type', 'athlete');
    // A trainer's invite is for athletes: skip the account-type step (Back still reaches it).
    setCurrentStep(2);
    lookupInvite(code, locale)
      .then((res) => setInviter(res.data))
      .catch(() => {
        // Unknown code: sign-up still works, the backend just ignores it.
      });
  }, [form, locale]);

  const validateCurrentStep = async () => {
    let fieldsToValidate: (keyof RegisterFormValues)[] = [];

    switch (currentStep) {
      case 1:
        fieldsToValidate = ['account_type'];
        break;
      case 2:
        fieldsToValidate = ['email', 'password', 'confirm_password'];
        break;
      case 3:
        fieldsToValidate = [
          'first_name',
          'last_name',
          'sex',
          'date_of_birth',
          'terms_accepted',
          'privacy_accepted',
          'health_data_consent',
        ];
        break;
    }

    const result = await form.trigger(fieldsToValidate);

    // Schema-level .refine() doesn't fire on field-level trigger,
    // so check password match manually for step 2
    if (currentStep === 2 && result) {
      const { password, confirm_password } = form.getValues();
      if (password !== confirm_password) {
        form.setError('confirm_password', {
          type: 'manual',
          message: t('passwords_dont_match'),
        });
        return false;
      }
    }

    return result;
  };

  const nextStep = async () => {
    const isValid = await validateCurrentStep();
    if (isValid && currentStep < TOTAL_STEPS) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  async function onSubmit(values: RegisterFormValues) {
    setIsLoading(true);
    try {
      // Convert date from YYYY-MM-DD (HTML input) to DD-MM-YYYY (API format)
      const rawDate = values.date_of_birth.trim();
      const [year, month, day] = rawDate.split('-');
      const dateOfBirth = `${day}-${month}-${year}`;

      const basePayload = {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        password: values.password,
        sex: SEX_MAP[values.sex] || values.sex,
        date_of_birth: dateOfBirth,
        terms_accepted: values.terms_accepted,
        privacy_accepted: values.privacy_accepted,
        health_data_consent: values.health_data_consent,
        ...(values.country?.trim() && { country: values.country.trim() }),
      };

      let tokens: AuthTokens | undefined;
      if (values.account_type === 'trainer') {
        const trainerPayload = {
          ...basePayload,
          ...(values.referral_code?.trim() && { referral_code: values.referral_code.trim() }),
        };
        tokens = (await registerTrainer(trainerPayload, locale)).data as AuthTokens;
      } else {
        const clientPayload = {
          ...basePayload,
          ...(values.weight_kg && {
            weight_in_grams: Math.round(parseFloat(values.weight_kg) * 1000),
          }),
          ...(values.height_cm && {
            height_in_millimeters: Math.round(parseFloat(values.height_cm) * 10),
          }),
          ...(values.invite_code?.trim() && { invite_code: values.invite_code.trim() }),
        };
        tokens = (await register(clientPayload, locale)).data as AuthTokens;
      }

      // #355: new users are logged in straight away and confirm their email later.
      // Phones use the mobile app, so they keep the success screen.
      if (tokens?.auth_token && !isPhoneLoginBlocked()) {
        try {
          const home = await completeSignIn(tokens, locale);
          // Invited athletes land on their contracts to accept the trainer's offer.
          // A wrong code doesn't connect anyone, so those users go home as usual.
          const code = values.account_type === 'athlete' ? values.invite_code?.trim() : '';
          const invited = code
            ? await lookupInvite(code, locale).then(
                () => true,
                () => false,
              )
            : false;
          router.push(invited ? '/contract' : home);
          return;
        } catch {
          clearSession();
        }
      }

      setRegistrationComplete(true);
      setCurrentStep(4);
    } catch (error: unknown) {
      // Map backend field-level errors to form fields
      const fieldErrors = getFieldErrors(error);
      if (fieldErrors) {
        Object.entries(fieldErrors).forEach(([field, message]) => {
          if (field in form.getValues()) {
            form.setError(field as keyof RegisterFormValues, { message });
          }
        });
      }
      const message = getErrorMessage(error, t('registration_error'));
      form.setError('root', { message });
    } finally {
      setIsLoading(false);
    }
  }

  const stepVariants = {
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 },
  };

  // Step 1: Account Type Selection
  const renderAccountTypeStep = () => (
    <motion.div
      key="step1"
      variants={stepVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <h2 className="text-2xl md:text-3xl font-light tracking-tight text-foreground">
          {t('choose_account_type')}
        </h2>
        <p className="text-muted-foreground">{t('choose_account_type_description')}</p>
      </div>

      <FormField
        control={form.control}
        name="account_type"
        render={({
          field,
        }: {
          field: ControllerRenderProps<RegisterFormValues, 'account_type'>;
        }) => (
          <FormItem className="space-y-4">
            <FormControl>
              <div className="grid gap-4">
                {/* Trainer Card */}
                <button
                  type="button"
                  onClick={() => field.onChange('trainer')}
                  className={`relative group p-6 rounded-lg border text-left transition-all duration-300 ${
                    field.value === 'trainer'
                      ? 'border-primary bg-primary/5 dark:bg-primary/10 shadow-lg shadow-primary/10'
                      : 'border-border hover:border-primary/50 hover:bg-muted'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-xl transition-colors ${
                        field.value === 'trainer'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
                      }`}
                    >
                      <ClipboardIcon />
                    </div>
                    <div className="flex-1">
                      <h3
                        className={`text-lg font-light mb-1 ${
                          field.value === 'trainer' ? 'text-primary' : 'text-foreground'
                        }`}
                      >
                        {t('trainer')}
                      </h3>
                      <p className="text-sm text-muted-foreground">{t('trainer_description')}</p>
                    </div>
                  </div>
                  {field.value === 'trainer' && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white"
                    >
                      <CheckIcon />
                    </motion.div>
                  )}
                </button>

                {/* Athlete Card */}
                <button
                  type="button"
                  onClick={() => field.onChange('athlete')}
                  className={`relative group p-6 rounded-lg border text-left transition-all duration-300 ${
                    field.value === 'athlete'
                      ? 'border-teal-accent bg-teal-accent/5 dark:bg-teal-accent/10 shadow-lg shadow-teal-accent/10'
                      : 'border-border hover:border-teal-accent/50 hover:bg-muted'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className={`p-3 rounded-xl transition-colors ${
                        field.value === 'athlete'
                          ? 'bg-teal-accent text-white'
                          : 'bg-muted text-muted-foreground group-hover:bg-teal-accent/10 group-hover:text-teal-accent'
                      }`}
                    >
                      <DumbbellIcon />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h3
                          className={`text-lg font-light ${
                            field.value === 'athlete' ? 'text-teal-accent' : 'text-foreground'
                          }`}
                        >
                          {t('athlete')}
                        </h3>
                        <span className="px-2 py-0.5 text-[11px] font-medium bg-success/10 text-success rounded-full">
                          {t('free')}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{t('athlete_description')}</p>
                    </div>
                  </div>
                  {field.value === 'athlete' && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 w-8 h-8 bg-teal-accent rounded-full flex items-center justify-center text-white"
                    >
                      <CheckIcon />
                    </motion.div>
                  )}
                </button>
              </div>
            </FormControl>
            <FormMessage className={undefined} />
          </FormItem>
        )}
      />

      <Button
        type="button"
        onClick={nextStep}
        disabled={!watchAccountType}
        variant={undefined}
        size={undefined}
        className="w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed group"
      >
        <span className="flex items-center gap-2">
          {t('continue')}
          <ArrowRightIcon />
        </span>
      </Button>
    </motion.div>
  );

  // Step 2: Account Credentials
  const renderCredentialsStep = () => (
    <motion.div
      key="step2"
      variants={stepVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <h2 className="text-2xl md:text-3xl font-light tracking-tight text-foreground">
          {t('create_account')}
        </h2>
        <p className="text-muted-foreground">{t('create_account_description')}</p>
      </div>

      <div className="space-y-4">
        {/* Email */}
        <FormField
          control={form.control}
          name="email"
          render={({ field }: { field: ControllerRenderProps<RegisterFormValues, 'email'> }) => (
            <FormItem className={undefined}>
              <FormLabel className="text-foreground font-normal">{t('email')}</FormLabel>
              <FormControl>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                    <MailIcon />
                  </div>
                  <Input
                    type="email"
                    placeholder={t('enter_email')}
                    className="h-12 pl-12 pr-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                    autoComplete="email"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormMessage className={undefined} />
            </FormItem>
          )}
        />

        {/* Password */}
        <FormField
          control={form.control}
          name="password"
          render={({ field }: { field: ControllerRenderProps<RegisterFormValues, 'password'> }) => (
            <FormItem className={undefined}>
              <FormLabel className="text-foreground font-normal">{t('password')}</FormLabel>
              <FormControl>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                    <LockIcon />
                  </div>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('create_password')}
                    className="h-12 pl-12 pr-12 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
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
              <FormMessage className={undefined} />
            </FormItem>
          )}
        />

        {/* Confirm Password */}
        <FormField
          control={form.control}
          name="confirm_password"
          render={({
            field,
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'confirm_password'>;
          }) => (
            <FormItem className={undefined}>
              <FormLabel className="text-foreground font-normal">{t('confirm_password')}</FormLabel>
              <FormControl>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                    <LockIcon />
                  </div>
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder={t('confirm_your_password')}
                    className="h-12 pl-12 pr-12 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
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
      </div>

      {/* Referral Code (trainers only) */}
      {watchAccountType === 'trainer' && (
        <FormField
          control={form.control}
          name="referral_code"
          render={({
            field,
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'referral_code'>;
          }) => (
            <FormItem>
              <FormLabel className="text-foreground font-normal">
                {t('referral_code')}{' '}
                <span className="text-muted-foreground text-xs">({t('optional')})</span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={t('enter_referral_code')}
                  className="h-12 px-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* Trainer invite code (athletes only, #356) */}
      {watchAccountType === 'athlete' && (
        <FormField
          control={form.control}
          name="invite_code"
          render={({
            field,
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'invite_code'>;
          }) => (
            <FormItem>
              <FormLabel className="text-foreground font-normal">
                {t('invite_code')}{' '}
                <span className="text-muted-foreground text-xs">({t('optional')})</span>
              </FormLabel>
              <FormControl>
                <Input
                  placeholder={t('enter_invite_code')}
                  autoCapitalize="characters"
                  className="h-12 px-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground uppercase"
                  {...field}
                />
              </FormControl>
              <p className="text-xs text-muted-foreground">{t('invite_code_hint')}</p>
              <FormMessage />
            </FormItem>
          )}
        />
      )}

      {/* Error Message */}
      {form.formState.errors.root && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20">
          <p className="text-error text-sm font-light">{form.formState.errors.root.message}</p>
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          onClick={prevStep}
          variant="outline"
          size={undefined}
          className="h-12 px-6 border-border rounded-full hover:bg-muted transition-all duration-200"
        >
          <ArrowLeftIcon />
        </Button>
        <Button
          type="button"
          onClick={nextStep}
          variant={undefined}
          size={undefined}
          className="flex-1 h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300 group"
        >
          <span className="flex items-center gap-2">
            {t('continue')}
            <ArrowRightIcon />
          </span>
        </Button>
      </div>
    </motion.div>
  );

  // Step 3: Personal Information
  const renderPersonalInfoStep = () => (
    <motion.div
      key="step3"
      variants={stepVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      <div className="space-y-2">
        <h2 className="text-2xl md:text-3xl font-light tracking-tight text-foreground">
          {t('tell_us_about_yourself')}
        </h2>
        <p className="text-muted-foreground">{t('personal_info_description')}</p>
      </div>

      <div className="space-y-4">
        {/* First Name & Last Name */}
        <div className="grid grid-cols-2 gap-4 items-start">
          <FormField
            control={form.control}
            name="first_name"
            render={({
              field,
            }: {
              field: ControllerRenderProps<RegisterFormValues, 'first_name'>;
            }) => (
              <FormItem className={undefined}>
                <FormLabel className="text-foreground font-normal">{t('first_name')}</FormLabel>
                <FormControl>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200">
                      <UserIcon />
                    </div>
                    <Input
                      placeholder={t('enter_first_name')}
                      className="h-12 pl-12 pr-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      {...field}
                    />
                  </div>
                </FormControl>
                <div className="min-h-5">
                  <FormMessage className={undefined} />
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="last_name"
            render={({
              field,
            }: {
              field: ControllerRenderProps<RegisterFormValues, 'last_name'>;
            }) => (
              <FormItem className={undefined}>
                <FormLabel className="text-foreground font-normal">{t('last_name')}</FormLabel>
                <FormControl>
                  <Input
                    placeholder={t('enter_last_name')}
                    className="h-12 px-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                    {...field}
                  />
                </FormControl>
                <div className="min-h-5">
                  <FormMessage className={undefined} />
                </div>
              </FormItem>
            )}
          />
        </div>

        {/* Gender Selection */}
        <FormField
          control={form.control}
          name="sex"
          render={({ field }: { field: ControllerRenderProps<RegisterFormValues, 'sex'> }) => (
            <FormItem className={undefined}>
              <FormLabel className="text-foreground font-normal">{t('gender')}</FormLabel>
              <FormControl>
                <div className="grid grid-cols-2 gap-3">
                  {(['male', 'female'] as const).map((gender) => (
                    <button
                      key={gender}
                      type="button"
                      onClick={() => field.onChange(gender)}
                      className={`h-12 px-4 rounded-full border font-normal transition-all duration-200 ${
                        field.value === gender
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border text-muted-foreground hover:border-primary/50'
                      }`}
                    >
                      {t(gender)}
                    </button>
                  ))}
                </div>
              </FormControl>
              <FormMessage className={undefined} />
            </FormItem>
          )}
        />

        {/* Date of Birth */}
        <FormField
          control={form.control}
          name="date_of_birth"
          render={({
            field,
          }: {
            field: ControllerRenderProps<RegisterFormValues, 'date_of_birth'>;
          }) => (
            <FormItem className={undefined}>
              <FormLabel className="text-foreground font-normal">{t('date_of_birth')}</FormLabel>
              <FormControl>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors duration-200 pointer-events-none">
                    <CalendarIcon />
                  </div>
                  <Input
                    type="date"
                    className="h-12 pl-12 pr-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground"
                    {...field}
                  />
                </div>
              </FormControl>
              <FormMessage className={undefined} />
            </FormItem>
          )}
        />

        {/* Optional: Weight & Height (athletes only) */}
        {watchAccountType === 'athlete' && (
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="weight_kg"
              render={({
                field,
              }: {
                field: ControllerRenderProps<RegisterFormValues, 'weight_kg'>;
              }) => (
                <FormItem className={undefined}>
                  <FormLabel className="text-foreground font-normal">{t('weight_kg')}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.1"
                      min="20"
                      max="300"
                      placeholder="75"
                      className="h-12 px-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className={undefined} />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="height_cm"
              render={({
                field,
              }: {
                field: ControllerRenderProps<RegisterFormValues, 'height_cm'>;
              }) => (
                <FormItem className={undefined}>
                  <FormLabel className="text-foreground font-normal">{t('height_cm')}</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="1"
                      min="100"
                      max="250"
                      placeholder="175"
                      className="h-12 px-4 bg-muted border-border rounded-xl focus:bg-card focus:border-primary focus:ring-primary/20 transition-all duration-200 text-foreground placeholder:text-muted-foreground"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage className={undefined} />
                </FormItem>
              )}
            />
          </div>
        )}

        {/* Terms & Privacy Checkboxes */}
        <div className="space-y-3 pt-2">
          <FormField
            control={form.control}
            name="terms_accepted"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    className={undefined}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-sm text-muted-foreground font-normal cursor-pointer">
                    {t('accept_terms')}
                  </FormLabel>
                  <FormMessage className={undefined} />
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="privacy_accepted"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    className={undefined}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-sm text-muted-foreground font-normal cursor-pointer">
                    {t('accept_privacy')}
                  </FormLabel>
                  <FormMessage className={undefined} />
                </div>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="health_data_consent"
            render={({ field }) => (
              <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                <FormControl>
                  <Checkbox
                    className={undefined}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <div className="space-y-1 leading-none">
                  <FormLabel className="text-sm text-muted-foreground font-normal cursor-pointer">
                    {t('accept_health_data')}
                  </FormLabel>
                  <FormMessage className={undefined} />
                </div>
              </FormItem>
            )}
          />
        </div>
      </div>

      {/* Error Message */}
      {form.formState.errors.root && (
        <div className="p-4 rounded-xl bg-error/10 border border-error/20">
          <p className="text-error text-sm font-light">{form.formState.errors.root.message}</p>
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          onClick={prevStep}
          variant="outline"
          size={undefined}
          className="h-12 px-6 border-border rounded-full hover:bg-muted transition-all duration-200"
        >
          <ArrowLeftIcon />
        </Button>
        <Button
          type="submit"
          disabled={isLoading}
          variant={undefined}
          size={undefined}
          className="flex-1 h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300 group"
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <LoadingSpinner />
              {t('creating_account')}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              {t('create_account_button')}
              <ArrowRightIcon />
            </span>
          )}
        </Button>
      </div>
    </motion.div>
  );

  // Step 4: Success
  const renderSuccessStep = () => (
    <motion.div
      key="step4"
      variants={stepVariants}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ duration: 0.3 }}
      className="space-y-8 text-center py-8"
    >
      {/* Success Animation */}
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
        className="relative mx-auto w-24 h-24"
      >
        <div className="absolute inset-0 bg-success/20 rounded-full animate-ping" />
        <div className="relative w-24 h-24 bg-gradient-to-br from-success to-success/80 rounded-full flex items-center justify-center shadow-lg shadow-success/30">
          <motion.svg
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.5, delay: 0.5 }}
            className="w-12 h-12 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}
          >
            <motion.path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </motion.svg>
        </div>
        {/* Sparkles */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7 }}
          className="absolute -top-2 -right-2 text-warning"
        >
          <SparkleIcon />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.9 }}
          className="absolute -bottom-1 -left-3 text-teal-accent"
        >
          <SparkleIcon />
        </motion.div>
      </motion.div>

      <div className="space-y-3">
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="text-2xl md:text-3xl font-light tracking-tight text-foreground"
        >
          {t('welcome_aboard')}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-muted-foreground max-w-sm mx-auto"
        >
          {t('check_email_message')}
        </motion.p>
      </div>

      {/* Email info card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="p-4 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20"
      >
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <MailIcon />
          </div>
          <div className="text-left">
            <p className="text-sm text-muted-foreground">{t('confirmation_sent_to')}</p>
            <p className="font-light text-foreground">{form.getValues('email')}</p>
          </div>
        </div>
      </motion.div>

      {form.getValues('account_type') === 'trainer' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.75 }}
          className="p-4 rounded-xl bg-teal-accent/5 dark:bg-teal-accent/10 border border-teal-accent/20 text-left"
        >
          <p className="text-sm font-light text-teal-accent mb-1">{t('trainer_dashboard_title')}</p>
          <p className="text-sm text-muted-foreground">{t('trainer_dashboard_info')}</p>
        </motion.div>
      )}

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
        <Link
          href="/login"
          className="inline-flex items-center justify-center gap-2 w-full h-12 bg-primary hover:bg-primary-hover text-primary-foreground font-normal rounded-full shadow-sm shadow-primary/20 hover:shadow-md hover:shadow-primary/25 transition-all duration-300"
        >
          {t('go_to_login')}
          <ArrowRightIcon />
        </Link>
      </motion.div>
    </motion.div>
  );

  // Progress indicator
  const renderProgressIndicator = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-2">
        {[1, 2, 3, 4].map((step) => (
          <div key={step} className="flex items-center">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-normal transition-all duration-300 ${
                currentStep > step
                  ? 'bg-success text-white'
                  : currentStep === step
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {currentStep > step ? <CheckIcon /> : step}
            </div>
            {step < 4 && (
              <div
                className={`w-12 sm:w-20 h-1 mx-1 rounded-full transition-all duration-300 ${
                  currentStep > step ? 'bg-success' : 'bg-border'
                }`}
              />
            )}
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span className={currentStep >= 1 ? 'text-primary font-medium' : ''}>{t('step_type')}</span>
        <span className={currentStep >= 2 ? 'text-primary font-medium' : ''}>
          {t('step_account')}
        </span>
        <span className={currentStep >= 3 ? 'text-primary font-medium' : ''}>
          {t('step_profile')}
        </span>
        <span className={currentStep >= 4 ? 'text-primary font-medium' : ''}>{t('step_done')}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {inviter && !registrationComplete && (
        <div className="p-4 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20">
          <p className="text-sm text-foreground">
            {t('invited_by', { name: `${inviter.first_name} ${inviter.last_name}`.trim() })}
          </p>
        </div>
      )}
      {!registrationComplete && renderProgressIndicator()}

      <Form {...form}>
        <form ref={formRef} onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <AnimatePresence mode="wait">
            {currentStep === 1 && renderAccountTypeStep()}
            {currentStep === 2 && renderCredentialsStep()}
            {currentStep === 3 && renderPersonalInfoStep()}
            {currentStep === 4 && renderSuccessStep()}
          </AnimatePresence>
        </form>
      </Form>
    </div>
  );
}
