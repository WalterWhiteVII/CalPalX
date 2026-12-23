import { MealEntry, WeightLogEntry } from '../types';
import { formatIsoDate } from './metabolism';

export interface DayBarData {
  date: string; // YYYY-MM-DD
  dayLabel: string; // Mon..Sun single letter
  calories: number;
  ratio: number; // calories / target (clamped for bar height)
  status: 'empty' | 'on_track' | 'over';
  isToday: boolean;
}

export interface WeeklyProgressSummary {
  days: DayBarData[];
  streakDays: number;
  daysOnTarget: number;
  daysLogged: number;
}

export interface WeightJourney {
  startWeightKg: number;
  currentWeightKg: number;
  goalWeightKg: number;
  percentComplete: number; // 0..100
  lostOrGainedKg: number;
  remainingKg: number;
  direction: 'lose' | 'gain' | 'maintain';
}

export interface DailyMood {
  emoji: string;
  badge: string;
  message: string;
  tone: 'emerald' | 'amber' | 'coral' | 'indigo';
}

const SHORT_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/**
 * Builds the last 7 days' calorie bar data and calculates the user's current logging/deficit streak.
 * Pure, O(N), zero allocations beyond 7 items — negligible CPU cost.
 */
export function buildWeeklyProgress(
  meals: MealEntry[],
  dailyTarget: number,
  referenceDate: Date = new Date()
): WeeklyProgressSummary {
  const caloriesByDate = new Map<string, number>();
  for (const m of meals) {
    caloriesByDate.set(m.date, (caloriesByDate.get(m.date) ?? 0) + m.totalCalories);
  }

  const todayIso = formatIsoDate(referenceDate);
  const days: DayBarData[] = [];
  let daysOnTarget = 0;
  let daysLogged = 0;

  // Build oldest -> newest (last 7 days ending today)
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset
    );
    const iso = formatIsoDate(dt);
    const calories = Math.round(caloriesByDate.get(iso) ?? 0);
    const hasLog = calories > 0;

    let status: DayBarData['status'] = 'empty';
    if (hasLog) {
      daysLogged++;
      // Allow a 5% grace margin on daily target to feel fair & encouraging
      if (calories <= dailyTarget * 1.05) {
        status = 'on_track';
        daysOnTarget++;
      } else {
        status = 'over';
      }
    }

    days.push({
      date: iso,
      dayLabel: SHORT_DAYS[dt.getDay()],
      calories,
      ratio: dailyTarget > 0 ? Math.min(1.25, calories / dailyTarget) : 0,
      status,
      isToday: iso === todayIso,
    });
  }

  // Count consecutive logged days ending today (or yesterday if user hasn't logged yet today)
  let streakDays = 0;
  const startOffset = (caloriesByDate.get(todayIso) ?? 0) > 0 ? 0 : 1;
  for (let offset = startOffset; offset < 365; offset++) {
    const dt = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset
    );
    const iso = formatIsoDate(dt);
    if ((caloriesByDate.get(iso) ?? 0) > 0) {
      streakDays++;
    } else {
      break;
    }
  }

  return {
    days,
    streakDays,
    daysOnTarget,
    daysLogged,
  };
}

/**
 * Computes percentage progress along the Start -> Current -> Goal weight journey.
 */
export function calculateWeightJourney(
  currentWeightKg: number,
  goalWeightKg: number,
  weights: WeightLogEntry[]
): WeightJourney {
  const diffToGoal = currentWeightKg - goalWeightKg;
  if (Math.abs(diffToGoal) < 0.05) {
    return {
      startWeightKg: currentWeightKg,
      currentWeightKg,
      goalWeightKg,
      percentComplete: 100,
      lostOrGainedKg: 0,
      remainingKg: 0,
      direction: 'maintain',
    };
  }

  const direction: 'lose' | 'gain' = diffToGoal > 0 ? 'lose' : 'gain';
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date));
  const earliestWeight = sorted.length > 0 ? sorted[0].weightKg : currentWeightKg;

  // Ensure startWeight makes sense relative to direction
  const startWeightKg =
    direction === 'lose'
      ? Math.max(earliestWeight, currentWeightKg)
      : Math.min(earliestWeight, currentWeightKg);

  const totalSpan = Math.abs(startWeightKg - goalWeightKg);
  const moved = Math.abs(startWeightKg - currentWeightKg);
  const remainingKg = Math.round(Math.abs(currentWeightKg - goalWeightKg) * 10) / 10;

  const percentComplete =
    totalSpan > 0.05 ? Math.max(0, Math.min(100, Math.round((moved / totalSpan) * 100))) : 0;

  return {
    startWeightKg: Math.round(startWeightKg * 10) / 10,
    currentWeightKg: Math.round(currentWeightKg * 10) / 10,
    goalWeightKg: Math.round(goalWeightKg * 10) / 10,
    percentComplete,
    lostOrGainedKg: Math.round(moved * 10) / 10,
    remainingKg,
    direction,
  };
}

/**
 * Fun, encouraging daily status badge based on intake vs target & streak.
 */
export function getDailyMood(
  intakeCalories: number,
  dailyTarget: number,
  streakDays: number
): DailyMood {
  if (intakeCalories === 0) {
    return {
      emoji: streakDays >= 2 ? '🔥' : '✨',
      badge: streakDays >= 2 ? `${streakDays}-Day Streak` : 'Fresh Day',
      message:
        streakDays >= 2
          ? `Keep your ${streakDays}-day streak alive — snap your first meal!`
          : 'Snap one meal photo to kick off today’s deficit.',
      tone: 'indigo',
    };
  }

  const ratio = dailyTarget > 0 ? intakeCalories / dailyTarget : 0;

  if (ratio > 1.05) {
    return {
      emoji: '⚡',
      badge: 'Over Target',
      message: 'A little over today — tomorrow is a clean reset!',
      tone: 'coral',
    };
  }

  if (ratio >= 0.8) {
    return {
      emoji: '🎯',
      badge: 'Dialed In',
      message: 'Right in the sweet spot for your deficit goal!',
      tone: 'emerald',
    };
  }

  if (ratio >= 0.4) {
    return {
      emoji: '🚀',
      badge: 'Great Pace',
      message: 'Awesome momentum — plenty of fuel left for later.',
      tone: 'emerald',
    };
  }

  return {
    emoji: '🌱',
    badge: 'Off to a Start',
    message: 'Nice start! Log your next meal with 1 photo.',
    tone: 'amber',
  };
}
