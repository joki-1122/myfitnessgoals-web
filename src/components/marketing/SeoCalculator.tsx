'use client';

import { useState } from 'react';
import { SeoToolId } from '@/data/tools';

type CalculatorLabels = {
  weightKg: string;
  weightKgOrm?: string;
  heightCm: string;
  age: string;
  sex: string;
  male: string;
  female: string;
  activity: string;
  sedentary: string;
  light: string;
  moderate: string;
  veryActive: string;
  goal: string;
  loseFat: string;
  maintain: string;
  buildMuscle: string;
  reps: string;
  calculate: string;
  maintenanceCalories: string;
  targetCalories: string;
  proteinRange: string;
  oneRepMax: string;
  perDay: string;
  disclaimer: string;
};

type SeoCalculatorProps = {
  toolId: SeoToolId;
  locale: string;
  labels: CalculatorLabels;
};

const activityMultipliers = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  veryActive: 1.725,
};

const calorieAdjustments = {
  loseFat: -400,
  maintain: 0,
  buildMuscle: 250,
};

function formatNumber(value: number, locale: string) {
  return Math.round(value).toLocaleString(locale === 'hr' ? 'hr-HR' : 'en-US');
}

export function SeoCalculator({ toolId, locale, labels }: SeoCalculatorProps) {
  const [weight, setWeight] = useState('80');
  const [height, setHeight] = useState('180');
  const [age, setAge] = useState('30');
  const [sex, setSex] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState<keyof typeof activityMultipliers>('moderate');
  const [goal, setGoal] = useState<keyof typeof calorieAdjustments>('maintain');
  const [reps, setReps] = useState('5');

  const w = Number(weight) || 0;
  const h = Number(height) || 0;
  const a = Number(age) || 0;
  const r = Number(reps) || 0;

  const bmr = 10 * w + 6.25 * h - 5 * a + (sex === 'male' ? 5 : -161);
  const maintenanceCalories = bmr * activityMultipliers[activity];
  const targetCalories = maintenanceCalories + calorieAdjustments[goal];
  const proteinLow = w * (goal === 'loseFat' ? 1.8 : 1.6);
  const proteinHigh = w * (goal === 'buildMuscle' ? 2.2 : 2);
  const oneRepMax = r <= 1 ? w : w * (1 + r / 30);

  return (
    <div className="rounded-lg border border-border bg-card p-6 shadow-subtle md:p-8">
      <div className="grid gap-5 md:grid-cols-2">
        {(toolId === 'tdee-calculator' ||
          toolId === 'protein-calculator' ||
          toolId === 'one-rep-max-calculator') && (
          <label className="space-y-2">
            <span className="text-sm font-normal text-foreground">
              {toolId === 'one-rep-max-calculator' && labels.weightKgOrm
                ? labels.weightKgOrm
                : labels.weightKg}
            </span>
            <input
              type="number"
              min="30"
              max="250"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
            />
          </label>
        )}

        {toolId === 'tdee-calculator' && (
          <>
            <label className="space-y-2">
              <span className="text-sm font-normal text-foreground">{labels.heightCm}</span>
              <input
                type="number"
                min="120"
                max="230"
                value={height}
                onChange={(event) => setHeight(event.target.value)}
                className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-normal text-foreground">{labels.age}</span>
              <input
                type="number"
                min="14"
                max="90"
                value={age}
                onChange={(event) => setAge(event.target.value)}
                className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-normal text-foreground">{labels.sex}</span>
              <select
                value={sex}
                onChange={(event) => setSex(event.target.value as 'male' | 'female')}
                className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
              >
                <option value="male">{labels.male}</option>
                <option value="female">{labels.female}</option>
              </select>
            </label>
            <label className="space-y-2">
              <span className="text-sm font-normal text-foreground">{labels.activity}</span>
              <select
                value={activity}
                onChange={(event) =>
                  setActivity(event.target.value as keyof typeof activityMultipliers)
                }
                className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
              >
                <option value="sedentary">{labels.sedentary}</option>
                <option value="light">{labels.light}</option>
                <option value="moderate">{labels.moderate}</option>
                <option value="veryActive">{labels.veryActive}</option>
              </select>
            </label>
          </>
        )}

        {(toolId === 'tdee-calculator' || toolId === 'protein-calculator') && (
          <label className="space-y-2">
            <span className="text-sm font-normal text-foreground">{labels.goal}</span>
            <select
              value={goal}
              onChange={(event) => setGoal(event.target.value as keyof typeof calorieAdjustments)}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
            >
              <option value="loseFat">{labels.loseFat}</option>
              <option value="maintain">{labels.maintain}</option>
              <option value="buildMuscle">{labels.buildMuscle}</option>
            </select>
          </label>
        )}

        {toolId === 'one-rep-max-calculator' && (
          <label className="space-y-2">
            <span className="text-sm font-normal text-foreground">{labels.reps}</span>
            <input
              type="number"
              min="1"
              max="20"
              value={reps}
              onChange={(event) => setReps(event.target.value)}
              className="h-12 w-full rounded-xl border border-border bg-background px-4 text-foreground"
            />
          </label>
        )}
      </div>

      <div className="mt-8 rounded-lg bg-secondary p-6">
        {toolId === 'tdee-calculator' && (
          <div className="grid gap-4 md:grid-cols-2">
            <Result
              label={labels.maintenanceCalories}
              value={`${formatNumber(maintenanceCalories, locale)} kcal`}
            />
            <Result
              label={labels.targetCalories}
              value={`${formatNumber(targetCalories, locale)} kcal`}
            />
          </div>
        )}
        {toolId === 'protein-calculator' && (
          <Result
            label={labels.proteinRange}
            value={`${formatNumber(proteinLow, locale)}-${formatNumber(proteinHigh, locale)} g ${labels.perDay}`}
          />
        )}
        {toolId === 'one-rep-max-calculator' && (
          <Result label={labels.oneRepMax} value={`${formatNumber(oneRepMax, locale)} kg`} />
        )}
        <p className="mt-5 text-sm leading-6 text-muted-foreground">{labels.disclaimer}</p>
      </div>
    </div>
  );
}

function Result({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm font-normal text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-light text-foreground tabular-nums">{value}</p>
    </div>
  );
}
