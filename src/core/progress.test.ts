import { describe, expect, it } from 'vitest';
import { buildWeeklyProgress, calculateWeightJourney, getDailyMood } from './progress';
import { MealEntry } from '../types';

function makeMeal(date: string, calories: number): MealEntry {
  return {
    id: `${date}-${calories}`,
    date,
    timestamp: Date.now(),
    mealType: 'lunch',
    title: 'Meal',
    items: [],
    totalCalories: calories,
    totalMacros: { proteinG: 30, carbsG: 40, fatG: 12, fiberG: 5 },
    tokensUsed: 0,
    groundedRatio: 1,
  };
}

describe('weekly progress, streak, and weight journey', () => {
  it('computes 7-day bars, on-target count, and consecutive streak accurately', () => {
    const ref = new Date(2026, 11, 23); // Dec 23, 2026
    const meals: MealEntry[] = [
      makeMeal('2026-12-21', 1800), // on target
      makeMeal('2026-12-22', 2350), // over target (> 2000 * 1.05)
      makeMeal('2026-12-23', 1900), // on target (today)
    ];

    const summary = buildWeeklyProgress(meals, 2000, ref);
    expect(summary.days).toHaveLength(7);
    expect(summary.days[6].isToday).toBe(true);
    expect(summary.daysLogged).toBe(3);
    expect(summary.daysOnTarget).toBe(2);
    expect(summary.streakDays).toBe(3);
    expect(summary.days[5].status).toBe('over');
    expect(summary.days[6].status).toBe('on_track');
  });

  it('tracks weight journey percentage from earliest weigh-in toward goal', () => {
    const journey = calculateWeightJourney(78, 74, [
      { date: '2026-11-01', weightKg: 82 }, // started at 82, goal 74 (8 kg total), now 78 (4 kg lost = 50%)
      { date: '2026-12-20', weightKg: 78 },
    ]);

    expect(journey.direction).toBe('lose');
    expect(journey.startWeightKg).toBe(82);
    expect(journey.lostOrGainedKg).toBe(4);
    expect(journey.remainingKg).toBe(4);
    expect(journey.percentComplete).toBe(50);
  });

  it('returns encouraging mood states for empty, dialed-in, and over-target days', () => {
    expect(getDailyMood(0, 2000, 4).badge).toBe('4-Day Streak');
    expect(getDailyMood(1750, 2000, 1).badge).toBe('Dialed In');
    expect(getDailyMood(2400, 2000, 1).tone).toBe('coral');
  });
});
