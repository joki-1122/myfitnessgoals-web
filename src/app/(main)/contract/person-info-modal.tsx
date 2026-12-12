'use client';

import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { VisuallyHidden } from '@radix-ui/react-visually-hidden';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useTranslations, useLocale } from 'next-intl';
import { formatDate, calculateAge } from '@/lib/date-utils';
import { Calendar, Ruler, Scale, User } from 'lucide-react';

type Person = {
  id: string;
  first_name: string;
  last_name: string;
  sex: string;
  weight_in_grams?: number;
  height_in_millimeters?: number;
  date_of_birth: string;
  assets: { type: string; url: string }[];
};

interface PersonInfoModalProps {
  person: Person | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PersonInfoModal({ person, open, onOpenChange }: PersonInfoModalProps) {
  const t = useTranslations('Contract');
  const locale = useLocale();

  if (!person) return null;

  const profileImage = person.assets?.find((a) => a.type === 'profile_image')?.url;
  const initials = `${person.first_name[0]}${person.last_name[0]}`.toUpperCase();
  const age = calculateAge(person.date_of_birth);
  const genderLabel =
    person.sex === 'M' ? t('Male') : person.sex === 'F' ? t('Female') : t('Other');

  const formatWeight = (weightInGrams?: number) => {
    if (!weightInGrams) return '-';
    return `${(weightInGrams / 1000).toFixed(1)} kg`;
  };

  const formatHeight = (heightInMm?: number) => {
    if (!heightInMm) return '-';
    return `${(heightInMm / 10).toFixed(1)} cm`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm p-0 overflow-hidden gap-0">
        <VisuallyHidden>
          <DialogTitle>
            {person.first_name} {person.last_name}
          </DialogTitle>
        </VisuallyHidden>
        {/* Header with avatar */}
        <div className="px-6 pt-8 pb-5 flex flex-col items-center text-center border-b border-border/60">
          <Avatar className="h-20 w-20 ring-4 ring-background">
            {profileImage && (
              <AvatarImage src={profileImage} alt={`${person.first_name} ${person.last_name}`} />
            )}
            <AvatarFallback className="text-xl font-normal bg-secondary text-muted-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <h2 className="mt-3 text-[15px] font-medium text-foreground">
            {person.first_name} {person.last_name}
          </h2>
          <Badge variant="secondary" className="mt-1.5">
            {genderLabel}
          </Badge>
        </div>

        {/* Info grid */}
        <div className="px-6 py-5 grid grid-cols-2 gap-4">
          <InfoItem
            icon={<Calendar className="size-4" />}
            label={t('Date of Birth')}
            value={formatDate(person.date_of_birth, locale)}
          />
          <InfoItem
            icon={<User className="size-4" />}
            label={t('Age')}
            value={age !== '-' ? `${age} ${t('years')}` : '-'}
          />
          {person.weight_in_grams !== undefined && (
            <>
              <InfoItem
                icon={<Scale className="size-4" />}
                label={t('Weight')}
                value={formatWeight(person.weight_in_grams)}
              />
              <InfoItem
                icon={<Ruler className="size-4" />}
                label={t('Height')}
                value={formatHeight(person.height_in_millimeters)}
              />
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoItem({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className="mt-0.5 text-muted-foreground">{icon}</div>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-normal text-foreground truncate">{value}</p>
      </div>
    </div>
  );
}
