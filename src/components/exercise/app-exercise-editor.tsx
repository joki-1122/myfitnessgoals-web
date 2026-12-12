'use client';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import React, { useEffect } from 'react';
import { Equipment, ExerciseModality, MuscleGroup } from '@/constants/enums';
import { MultiSelect } from '@/components/app-multi-select';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { useTranslations } from 'next-intl';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export const FullExerciseSchema = z.object({
  id: z.string().uuid(), // required for fetched items
  name: z.string(),
  description: z.string(),
  link: z.string().optional(),
  modality: z.nativeEnum(ExerciseModality),
  primary_muscle_groups: z.array(z.string()),
  secondary_muscle_groups: z.array(z.string()),
  equipments: z.array(z.string()),
});

export const CreateExerciseSchema = z
  .object({
    name: z.string().min(1, 'validation.nameRequired').max(100, 'validation.exerciseNameMax'),
    description: z.string().min(1, 'validation.descriptionRequired'),
    link: z.string().url('validation.invalidUrl').optional().or(z.literal('')),
    modality: z.nativeEnum(ExerciseModality, { required_error: 'validation.modalityRequired' }),
    primary_muscle_groups: z.array(z.string()).min(1, 'validation.primaryMuscleRequired'),
    secondary_muscle_groups: z.array(z.string()),
    equipments: z.array(z.string()).min(1, 'validation.equipmentRequired'),
  })
  .refine(
    (data) => !data.primary_muscle_groups.some((g) => data.secondary_muscle_groups.includes(g)),
    { message: 'validation.muscleGroupOverlap', path: ['secondary_muscle_groups'] },
  );
export type Exercise = z.infer<typeof FullExerciseSchema>;
export type CreateExercise = z.infer<typeof CreateExerciseSchema>;

interface ExerciseEditorProps {
  value: Partial<Exercise>; // accepts both CreateExercise (no id) and Exercise (with id)
  onChange: (exercise: CreateExercise) => void;
  onSubmit: (exercise: CreateExercise) => void;
}

export function ExerciseEditor({ value, onChange, onSubmit }: ExerciseEditorProps) {
  const {
    register,
    setValue,
    getValues,
    watch,
    formState: { errors },
    handleSubmit,
  } = useForm<CreateExercise>({
    resolver: zodResolver(CreateExerciseSchema),
    mode: 'onChange',
    defaultValues: {
      name: '',
      description: '',
      link: '',
      modality: ExerciseModality.WeightAndReps,
      primary_muscle_groups: [],
      secondary_muscle_groups: [],
      equipments: [],
      ...value, // override any fields from props
    },
  });

  useEffect(() => {
    const subscription = watch((val) => {
      onChange(val as Exercise);
    });
    return () => subscription.unsubscribe();
  }, [watch, onChange]);

  // Submit handler
  const onFormSubmit = handleSubmit((data) => {
    onSubmit(data);
  });

  const primaryGroups = watch('primary_muscle_groups');
  const secondaryGroups = watch('secondary_muscle_groups');
  const hasMuscleGroupOverlap = primaryGroups?.some((g) => secondaryGroups?.includes(g)) ?? false;

  const equipmentOptions = Object.values(Equipment);
  const musclesOptions = Object.values(MuscleGroup);
  const t = useTranslations('Exercise');
  const tShared = useTranslations();

  return (
    <form onSubmit={onFormSubmit}>
      <div className="grid gap-4">
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="name" className={undefined}>
            {t('Name')}
          </Label>
          <div className="col-span-3">
            <Input
              className={undefined}
              type={undefined}
              id="name"
              {...register('name')}
              placeholder={t('Exercise name')}
            />
            {errors.name && (
              <p className="text-sm text-error">{tShared(errors.name.message as string)}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="description" className={undefined}>
            {t('Description')}
          </Label>
          <div className="col-span-3">
            <Textarea
              className={undefined}
              id="description"
              {...register('description')}
              placeholder={t('Exercise description')}
            />
            {errors.description && (
              <p className="text-sm text-error">{tShared(errors.description.message as string)}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label className={undefined}>{t('Modality')}</Label>
          <div className="col-span-3">
            <Select
              value={watch('modality')}
              onValueChange={(val) =>
                setValue('modality', val as ExerciseModality, { shouldValidate: true })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder={t('Select modality')} />
              </SelectTrigger>
              <SelectContent>
                {Object.values(ExerciseModality).map((m) => (
                  <SelectItem key={m} value={m}>
                    {t(`modality_${m}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.modality && (
              <p className="text-sm text-error">{tShared(errors.modality.message as string)}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="link" className={undefined}>
            {t('Link')}
          </Label>
          <div className="col-span-3">
            <Input
              className={undefined}
              type={undefined}
              id="link"
              {...register('link')}
              placeholder="https://example.com/bench"
            />
            {errors.link && (
              <p className="text-sm text-error">{tShared(errors.link.message as string)}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label className={undefined}>{t('Primary muscles')}</Label>
          <div className="col-span-3">
            <MultiSelect
              options={musclesOptions}
              selected={getValues('primary_muscle_groups')}
              onChange={(val) => setValue('primary_muscle_groups', val, { shouldValidate: true })}
              placeholder={t('Select primary muscles')}
            />
            {errors.primary_muscle_groups && (
              <p className="text-sm text-error">
                {tShared(errors.primary_muscle_groups.message as string)}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label className={undefined}>{t('Secondary muscles')}</Label>
          <div className="col-span-3">
            <MultiSelect
              options={musclesOptions}
              selected={getValues('secondary_muscle_groups') ?? []}
              onChange={(val) => setValue('secondary_muscle_groups', val, { shouldValidate: true })}
              placeholder={t('Select secondary muscles')}
            />
            {hasMuscleGroupOverlap && (
              <p className="text-sm text-error mt-1">{tShared('validation.muscleGroupOverlap')}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label className={undefined}>{t('Equipment')}</Label>
          <div className="col-span-3">
            <MultiSelect
              options={equipmentOptions}
              selected={getValues('equipments') ?? []}
              onChange={(val) => setValue('equipments', val, { shouldValidate: true })}
              placeholder={t('Select equipment')}
            />
            {errors.equipments && (
              <p className="text-sm text-error">{tShared(errors.equipments.message as string)}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end mt-4">
        <Button type="submit" className={undefined} variant={undefined} size={undefined}>
          {tShared('Save')}
        </Button>
      </div>
    </form>
  );
}
