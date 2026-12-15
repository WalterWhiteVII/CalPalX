import { describe, expect, it } from 'vitest';
import {
  calculateBMR,
  calculateDailyProgress,
  calculateGoalProjection,
  calculateMetabolism,
  calculateRollingAverageDeficit,
  calculateTDEE,
  DEFAULT_PROFILE,
  KCAL_PER_KG,
} from './metabolism';
import { MealEntry, UserProfile } from '../types';

describe('metabolism engine', () => {
  it('calculates Mifflin-St Jeor BMR accurately for male and female profiles', () => {
    // Male: 10*80 + 6.25*180 - 5*30 + 5 = 800 + 1125 - 150 + 5 = 1780
    expect(
      calculateBMR({ sex: 'male', age: 30, heightCm: 180, currentWeightKg: 80 })
    ).toBe(1780);

    // Female: 10*62 + 6.25*165 - 5*28 - 161 = 620 + 1031.25 - 140 - 161 = 1350.25 -> 1350
    expect(
      calculateBMR({ sex: 'female', age: 28, heightCm: 165, currentWeightKg: 62 })
    ).toBe(1350);
  });

  it('computes TDEE and below-BMR warnings cleanly', () => {
    const profile: UserProfile = {
      ...DEFAULT_PROFILE,
      sex: 'male',
      age: 30,
      heightCm: 180,
      currentWeightKg: 80,
      activityLevel: 'sedentary', // 1.2x -> 2136
      targetDailyDeficit: 500, // target 1636 < BMR 1780
    };

    expect(calculateTDEE(profile)).toBe(2136);
    const meta = calculateMetabolism(profile);
    expect(meta.bmr).toBe(1780);
    expect(meta.tdee).toBe(2136);
    expect(meta.dailyTargetCalories).toBe(1636);
    expect(meta.belowBmrWarning).toBe(true);
    expect(meta.aggressiveDeficitWarning).toBe(false);
  });

  it('projects exact days and weeks to goal weight for weight loss', () => {
    const profile: UserProfile = {
      ...DEFAULT_PROFILE,
      currentWeightKg: 80,
      goalWeightKg: 75, // 5 kg = 38,500 kcal
      targetDailyDeficit: 500,
    };
    const refDate = new Date(2026, 0, 1); // Jan 1, 2026
    const proj = calculateGoalProjection(profile, undefined, refDate);

    expect(proj.direction).toBe('lose');
    expect(proj.weightDeltaKg).toBe(5);
    expect(proj.totalKcalRequired).toBe(5 * KCAL_PER_KG);
    expect(proj.estimatedDays).toBe(77); // 38500 / 500 = 77 days
    expect(proj.estimatedWeeks).toBe(11);
    expect(proj.estimatedGoalDate).toBe('2026-03-19');
  });

  it('handles non-deficit stall and goal-reached states gracefully', () => {
    const stalled = calculateGoalProjection(
      { ...DEFAULT_PROFILE, currentWeightKg: 82, goalWeightKg: 75 },
      -100 // eating in surplus while wanting to lose
    );
    expect(stalled.estimatedDays).toBeNull();
    expect(stalled.estimatedGoalDate).toBeNull();

    const reached = calculateGoalProjection({
      ...DEFAULT_PROFILE,
      currentWeightKg: 75,
      goalWeightKg: 75,
    });
    expect(reached.direction).toBe('maintain');
    expect(reached.estimatedDays).toBe(0);
  });

  it('aggregates daily progress and 7-day rolling deficit', () => {
    const meta = calculateMetabolism({
      ...DEFAULT_PROFILE,
      sex: 'male',
      age: 30,
      heightCm: 180,
      currentWeightKg: 80,
      activityLevel: 'moderate', // BMR 1780, TDEE 2759
      targetDailyDeficit: 500,
    });

    const makeMeal = (date: string, cal: number): MealEntry => ({
      id: `${date}-${cal}`,
      date,
      timestamp: Date.now(),
      mealType: 'lunch',
      title: 'Meal',
      items: [],
      totalCalories: cal,
      totalMacros: { proteinG: 40, carbsG: 50, fatG: 15, fiberG: 6 },
      tokensUsed: 0,
      groundedRatio: 1,
    });

    const progress = calculateDailyProgress([makeMeal('2026-12-14', 1900)], meta);
    expect(progress.intakeCalories).toBe(1900);
    expect(progress.deficitVsTdee).toBe(meta.tdee - 1900);
    expect(progress.deltaVsBmr).toBe(1900 - meta.bmr);

    const rolling = calculateRollingAverageDeficit(
      [
        makeMeal('2026-12-12', 2000),
        makeMeal('2026-12-13', 2200),
        makeMeal('2026-12-14', 2100),
      ],
      meta.tdee
    );
    expect(rolling?.daysLogged).toBe(3);
    expect(rolling?.avgIntake).toBe(2100);
    expect(rolling?.avgDeficit).toBe(meta.tdee - 2100);
  });
});
