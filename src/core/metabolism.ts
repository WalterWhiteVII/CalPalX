import {
  ActivityLevel,
  DailyProgress,
  GoalProjection,
  Macros,
  MealEntry,
  MetabolismSummary,
  UserProfile,
} from '../types';

/** Energy density of 1 kg of human body weight change (approx. 7,700 kcal/kg ≈ 3,500 kcal/lb) */
export const KCAL_PER_KG = 7700;
export const KG_TO_LB = 2.2046226218;

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { multiplier: number; label: string; shortLabel: string; description: string }
> = {
  sedentary: {
    multiplier: 1.2,
    label: 'Sedentary',
    shortLabel: 'Sedentary',
    description: 'Desk job, little or no formal exercise',
  },
  light: {
    multiplier: 1.375,
    label: 'Lightly Active',
    shortLabel: 'Light',
    description: 'Light walks or exercise 1–3 days/wk',
  },
  moderate: {
    multiplier: 1.55,
    label: 'Moderately Active',
    shortLabel: 'Moderate',
    description: 'Exercise 3–5 days/wk',
  },
  active: {
    multiplier: 1.725,
    label: 'Very Active',
    shortLabel: 'Active',
    description: 'Hard training 6–7 days/wk',
  },
  very_active: {
    multiplier: 1.9,
    label: 'Athlete',
    shortLabel: 'Athlete',
    description: 'Physical job or 2× daily workouts',
  },
};

export const DEFAULT_PROFILE: UserProfile = {
  sex: 'male',
  age: 29,
  heightCm: 176,
  currentWeightKg: 82,
  goalWeightKg: 74,
  activityLevel: 'light',
  targetDailyDeficit: 500,
  unitSystem: 'imperial',
};

/**
 * Mifflin-St Jeor equation — clinically validated BMR estimate (±5% for most adults).
 * Male:   10 * weight(kg) + 6.25 * height(cm) - 5 * age + 5
 * Female: 10 * weight(kg) + 6.25 * height(cm) - 5 * age - 161
 */
export function calculateBMR(profile: Pick<UserProfile, 'sex' | 'age' | 'heightCm' | 'currentWeightKg'>): number {
  const weight = Math.max(25, profile.currentWeightKg);
  const height = Math.max(100, profile.heightCm);
  const age = Math.max(13, Math.min(110, profile.age));
  const base = 10 * weight + 6.25 * height - 5 * age;
  const sexOffset = profile.sex === 'male' ? 5 : -161;
  return Math.round(base + sexOffset);
}

/**
 * Total Daily Energy Expenditure = BMR × Activity Multiplier.
 */
export function calculateTDEE(profile: UserProfile): number {
  const bmr = calculateBMR(profile);
  const { multiplier } = ACTIVITY_MULTIPLIERS[profile.activityLevel];
  return Math.round(bmr * multiplier);
}

/**
 * Full metabolic summary comparing BMR, TDEE, and daily calorie target.
 */
export function calculateMetabolism(profile: UserProfile): MetabolismSummary {
  const bmr = calculateBMR(profile);
  const tdee = calculateTDEE(profile);
  const rawTarget = tdee - profile.targetDailyDeficit;
  // Soft floor at 1200 kcal for display safety while still flagging below-BMR warning
  const dailyTargetCalories = Math.max(1000, Math.round(rawTarget));

  return {
    bmr,
    tdee,
    dailyTargetCalories,
    belowBmrWarning: dailyTargetCalories < bmr,
    aggressiveDeficitWarning: profile.targetDailyDeficit > 1000,
  };
}

/**
 * Aggregates all meals for a given YYYY-MM-DD date and compares them against BMR, TDEE, and daily target.
 */
export function calculateDailyProgress(
  mealsForDay: MealEntry[],
  metabolism: MetabolismSummary
): DailyProgress {
  let intakeCalories = 0;
  const macros: Macros = { proteinG: 0, carbsG: 0, fatG: 0, fiberG: 0 };

  for (const meal of mealsForDay) {
    intakeCalories += meal.totalCalories;
    macros.proteinG += meal.totalMacros.proteinG;
    macros.carbsG += meal.totalMacros.carbsG;
    macros.fatG += meal.totalMacros.fatG;
    macros.fiberG += meal.totalMacros.fiberG;
  }

  intakeCalories = Math.round(intakeCalories);
  macros.proteinG = Math.round(macros.proteinG * 10) / 10;
  macros.carbsG = Math.round(macros.carbsG * 10) / 10;
  macros.fatG = Math.round(macros.fatG * 10) / 10;
  macros.fiberG = Math.round(macros.fiberG * 10) / 10;

  const deficitVsTdee = metabolism.tdee - intakeCalories;
  const deltaVsBmr = intakeCalories - metabolism.bmr;
  const remainingCalories = metabolism.dailyTargetCalories - intakeCalories;
  const targetProgressRatio =
    metabolism.dailyTargetCalories > 0
      ? intakeCalories / metabolism.dailyTargetCalories
      : 0;

  return {
    intakeCalories,
    macros,
    deficitVsTdee,
    deltaVsBmr,
    remainingCalories,
    targetProgressRatio,
  };
}

/**
 * Computes rolling average daily deficit across logged days (up to `windowDays` most recent days with logs).
 * Returns null if there are no logged days yet.
 */
export function calculateRollingAverageDeficit(
  allMeals: MealEntry[],
  tdee: number,
  windowDays = 7
): { avgDeficit: number; avgIntake: number; daysLogged: number } | null {
  if (allMeals.length === 0) return null;

  const caloriesByDate = new Map<string, number>();
  for (const meal of allMeals) {
    caloriesByDate.set(meal.date, (caloriesByDate.get(meal.date) ?? 0) + meal.totalCalories);
  }

  const sortedDates = Array.from(caloriesByDate.keys()).sort().slice(-windowDays);
  if (sortedDates.length === 0) return null;

  let sumIntake = 0;
  for (const d of sortedDates) {
    sumIntake += caloriesByDate.get(d) ?? 0;
  }

  const avgIntake = Math.round(sumIntake / sortedDates.length);
  const avgDeficit = Math.round(tdee - avgIntake);

  return {
    avgDeficit,
    avgIntake,
    daysLogged: sortedDates.length,
  };
}

/**
 * Projects time to goal weight given current profile and an optional observed daily deficit.
 * If `observedDailyDeficit` is omitted, uses `profile.targetDailyDeficit`.
 */
export function calculateGoalProjection(
  profile: UserProfile,
  observedDailyDeficit?: number | null,
  referenceDate: Date = new Date()
): GoalProjection {
  const diffKg = Math.round((profile.currentWeightKg - profile.goalWeightKg) * 100) / 100;

  if (Math.abs(diffKg) < 0.05) {
    return {
      direction: 'maintain',
      weightDeltaKg: 0,
      totalKcalRequired: 0,
      effectiveDailyDeficit: 0,
      estimatedDays: 0,
      estimatedWeeks: 0,
      estimatedGoalDate: formatIsoDate(referenceDate),
      weeklyRateKg: 0,
      statusMessage: 'You are at your goal weight!',
    };
  }

  const direction: 'lose' | 'gain' = diffKg > 0 ? 'lose' : 'gain';
  const weightDeltaKg = Math.abs(diffKg);
  const totalKcalRequired = Math.round(weightDeltaKg * KCAL_PER_KG);

  const dailyDeficit =
    typeof observedDailyDeficit === 'number'
      ? observedDailyDeficit
      : profile.targetDailyDeficit;

  // For weight loss we need positive deficit; for weight gain we need negative deficit (surplus)
  const effectivePace = direction === 'lose' ? dailyDeficit : -dailyDeficit;

  if (effectivePace <= 25) {
    return {
      direction,
      weightDeltaKg,
      totalKcalRequired,
      effectiveDailyDeficit: Math.round(dailyDeficit),
      estimatedDays: null,
      estimatedWeeks: null,
      estimatedGoalDate: null,
      weeklyRateKg: Math.round(((dailyDeficit * 7) / KCAL_PER_KG) * 100) / 100,
      statusMessage:
        direction === 'lose'
          ? 'Increase daily deficit to start trending toward your goal.'
          : 'Add a daily calorie surplus to move toward your goal weight.',
    };
  }

  const estimatedDays = Math.ceil(totalKcalRequired / effectivePace);
  const estimatedWeeks = Math.round((estimatedDays / 7) * 10) / 10;
  const weeklyRateKg = Math.round(((effectivePace * 7) / KCAL_PER_KG) * 100) / 100;

  const targetDate = new Date(referenceDate.getTime());
  targetDate.setDate(targetDate.getDate() + estimatedDays);

  return {
    direction,
    weightDeltaKg,
    totalKcalRequired,
    effectiveDailyDeficit: Math.round(dailyDeficit),
    estimatedDays,
    estimatedWeeks,
    estimatedGoalDate: formatIsoDate(targetDate),
    weeklyRateKg,
    statusMessage: `${estimatedWeeks} weeks (${estimatedDays} days) at ${Math.round(effectivePace)} kcal/day ${
      direction === 'lose' ? 'deficit' : 'surplus'
    }`,
  };
}

export function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatFriendlyDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatWeight(kg: number, unit: 'metric' | 'imperial'): string {
  if (unit === 'imperial') {
    const lb = kg * KG_TO_LB;
    return `${lb.toFixed(1)} lb`;
  }
  return `${kg.toFixed(1)} kg`;
}

export function kgToLb(kg: number): number {
  return Math.round(kg * KG_TO_LB * 10) / 10;
}

export function lbToKg(lb: number): number {
  return Math.round((lb / KG_TO_LB) * 100) / 100;
}

export function cmToFtIn(cm: number): { feet: number; inches: number } {
  const totalInches = Math.round(cm / 2.54);
  return {
    feet: Math.floor(totalInches / 12),
    inches: totalInches % 12,
  };
}

export function ftInToCm(feet: number, inches: number): number {
  return Math.round((feet * 12 + inches) * 2.54);
}
