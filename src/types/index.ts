export type Sex = 'male' | 'female';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type UnitSystem = 'metric' | 'imperial';

export type LlmProvider = 'gemini' | 'groq' | 'openrouter';

export type NutritionSource = 'usda_local' | 'usda_fdc' | 'open_food_facts' | 'llm_fallback';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export interface UserProfile {
  sex: Sex;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  goalWeightKg: number;
  activityLevel: ActivityLevel;
  /** Desired daily calorie deficit (positive = lose weight, negative = surplus/gain) */
  targetDailyDeficit: number;
  unitSystem: UnitSystem;
}

export interface LlmSettings {
  provider: LlmProvider;
  apiKey: string;
  model: string;
  /** Optional free USDA FDC API key; defaults to DEMO_KEY when empty */
  usdaApiKey: string;
}

export interface Macros {
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

export interface NutritionPer100g {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  source: NutritionSource;
  fdcId?: string;
  barcode?: string;
  aliases?: string[];
}

export interface ScannedFoodItem {
  id: string;
  /** Name detected by the vision model or chosen by the user */
  name: string;
  /** Matched canonical USDA/OFF food name */
  matchedName: string;
  /** Estimated edible weight in grams */
  grams: number;
  /** Cooking / preparation method affecting hidden fats */
  prepMethod?: string;
  /** True for inferred cooking oil, butter, sauce, or dressing */
  isHiddenCalorie?: boolean;
  /** 0..1 confidence from vision + nutrition match */
  confidence: number;
  source: NutritionSource;
  per100g: NutritionPer100g;
  /** Computed from per100g * (grams / 100) */
  calories: number;
  macros: Macros;
}

export interface MealEntry {
  id: string;
  /** YYYY-MM-DD local date string */
  date: string;
  timestamp: number;
  mealType: MealType;
  title: string;
  photoUri?: string;
  items: ScannedFoodItem[];
  totalCalories: number;
  totalMacros: Macros;
  /** Estimated LLM tokens used (0 for search/barcode/cache) */
  tokensUsed: number;
  /** Share of calories backed by authoritative USDA/OFF data (0..1) */
  groundedRatio: number;
}

export interface WeightLogEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface MetabolismSummary {
  bmr: number;
  tdee: number;
  dailyTargetCalories: number;
  /** True if daily target falls below BMR (safety notice) */
  belowBmrWarning: boolean;
  /** True if target deficit exceeds 1000 kcal/day */
  aggressiveDeficitWarning: boolean;
}

export interface DailyProgress {
  intakeCalories: number;
  macros: Macros;
  /** TDEE - intake (positive = calorie deficit, negative = surplus) */
  deficitVsTdee: number;
  /** intake - BMR (negative = below basal metabolic rate) */
  deltaVsBmr: number;
  /** dailyTarget - intake (positive = calories remaining) */
  remainingCalories: number;
  targetProgressRatio: number;
}

export interface GoalProjection {
  direction: 'lose' | 'gain' | 'maintain';
  weightDeltaKg: number;
  totalKcalRequired: number;
  effectiveDailyDeficit: number;
  estimatedDays: number | null;
  estimatedWeeks: number | null;
  estimatedGoalDate: string | null;
  weeklyRateKg: number;
  statusMessage: string;
}

export interface PhotoScanResult {
  mealTitle: string;
  items: ScannedFoodItem[];
  totalCalories: number;
  totalMacros: Macros;
  tokensUsed: number;
  groundedRatio: number;
  providerUsed: string;
  usedDemoFallback: boolean;
  notes?: string;
}

export type UserRole = 'user' | 'admin';

export interface UserAccount {
  /** Normalized username (can also be an email like varunm0594@gmail.com) */
  username: string;
  /** Salted/hashed 4-digit PIN string */
  pinHash: string;
  role: UserRole;
  createdAt: number;
  lastLoginAt: number;
  lastActiveAt: number;
  /** Number of live AI photo uploads consumed by this user */
  uploadsUsed: number;
  /** Per-user max AI photo uploads (defaults to 5; admins are unlimited) */
  uploadLimit: number;
  totalMealsLogged: number;
  totalTokensUsed: number;
}

export type UsageEventType = 'photo_scan' | 'photo_scan_error' | 'meal_logged' | 'login' | 'pin_reset';

export interface UsageEvent {
  id: string;
  timestamp: number;
  date: string; // YYYY-MM-DD
  username: string;
  type: UsageEventType;
  provider?: string;
  model?: string;
  tokensUsed?: number;
  groundedRatio?: number;
  mealTitle?: string;
  sourceMethod?: 'photo' | 'search' | 'barcode' | 'demo';
  errorMessage?: string;
}

export interface AdminStatsSummary {
  totalUsers: number;
  activeUsersToday: number;
  usersAtUploadLimit: number;
  totalPhotoScans: number;
  failedPhotoScans: number;
  totalTokensUsed: number;
  avgTokensPerScan: number;
  avgGroundedRatio: number;
  totalMealsLogged: number;
  mealsByMethod: {
    photo: number;
    search: number;
    barcode: number;
    demo: number;
  };
  scansByModel: Record<string, { scans: number; tokens: number }>;
}
