import AsyncStorage from '@react-native-async-storage/async-storage';
import { createUserAccount, isAdminEmail, normalizeEmail } from '../core/auth';
import { DEFAULT_PROFILE, formatIsoDate } from '../core/metabolism';
import { exportNutritionCache, hydrateNutritionCache } from '../core/nutritionDb';
import { DEFAULT_LLM_SETTINGS } from '../core/photoAnalyzer';
import {
  LlmSettings,
  MealEntry,
  NutritionPer100g,
  UsageEvent,
  UserAccount,
  UserProfile,
  WeightLogEntry,
} from '../types';

const GLOBAL_KEYS = {
  SESSION_EMAIL: 'calpalx:session:email:v1',
  ACCOUNTS: 'calpalx:accounts:v1',
  USAGE_EVENTS: 'calpalx:usage_events:v1',
  NUTRITION_CACHE: 'calpalx:nutrition_cache:v1',
  // Legacy single-user keys (used for one-time migration on first login)
  LEGACY_PROFILE: 'calpalx:profile:v1',
  LEGACY_MEALS: 'calpalx:meals:v1',
  LEGACY_WEIGHTS: 'calpalx:weights:v1',
  LEGACY_LLM_SETTINGS: 'calpalx:llm_settings:v1',
};

const MAX_USAGE_EVENTS = 500;
const DEPRECATED_GEMINI_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.0-flash',
  'gemini-1.5-flash',
]);

function userKeys(rawEmail: string) {
  const email = normalizeEmail(rawEmail);
  return {
    PROFILE: `calpalx:u:${email}:profile:v1`,
    MEALS: `calpalx:u:${email}:meals:v1`,
    WEIGHTS: `calpalx:u:${email}:weights:v1`,
    LLM_SETTINGS: `calpalx:u:${email}:llm_settings:v1`,
  };
}

export interface GlobalAuthState {
  currentUserEmail: string | null;
  accounts: Record<string, UserAccount>;
  usageEvents: UsageEvent[];
}

export interface UserPersistedState {
  profile: UserProfile;
  meals: MealEntry[];
  weights: WeightLogEntry[];
  llmSettings: LlmSettings;
}

export async function loadGlobalAuthState(): Promise<GlobalAuthState> {
  try {
    const [sessionEmailRaw, accountsRaw, eventsRaw, cacheRaw] = await Promise.all([
      AsyncStorage.getItem(GLOBAL_KEYS.SESSION_EMAIL),
      AsyncStorage.getItem(GLOBAL_KEYS.ACCOUNTS),
      AsyncStorage.getItem(GLOBAL_KEYS.USAGE_EVENTS),
      AsyncStorage.getItem(GLOBAL_KEYS.NUTRITION_CACHE),
    ]);

    if (cacheRaw) {
      hydrateNutritionCache(JSON.parse(cacheRaw) as Record<string, NutritionPer100g>);
    }

    const accounts: Record<string, UserAccount> = accountsRaw
      ? (JSON.parse(accountsRaw) as Record<string, UserAccount>)
      : {};

    // Ensure admin role stays synced if admin email is present
    for (const key of Object.keys(accounts)) {
      if (isAdminEmail(accounts[key].email)) {
        accounts[key].role = 'admin';
      }
    }

    const usageEvents: UsageEvent[] = eventsRaw ? (JSON.parse(eventsRaw) as UsageEvent[]) : [];
    const currentUserEmail = sessionEmailRaw ? normalizeEmail(sessionEmailRaw) : null;

    return { currentUserEmail, accounts, usageEvents };
  } catch {
    return {
      currentUserEmail: null,
      accounts: {},
      usageEvents: [],
    };
  }
}

export async function saveSessionEmail(email: string | null): Promise<void> {
  if (!email) {
    await AsyncStorage.removeItem(GLOBAL_KEYS.SESSION_EMAIL);
  } else {
    await AsyncStorage.setItem(GLOBAL_KEYS.SESSION_EMAIL, normalizeEmail(email));
  }
}

export async function saveAccounts(accounts: Record<string, UserAccount>): Promise<void> {
  await AsyncStorage.setItem(GLOBAL_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export async function saveUsageEvents(events: UsageEvent[]): Promise<void> {
  const trimmed = events.slice(-MAX_USAGE_EVENTS);
  await AsyncStorage.setItem(GLOBAL_KEYS.USAGE_EVENTS, JSON.stringify(trimmed));
}

export function upsertUserLogin(
  accounts: Record<string, UserAccount>,
  rawEmail: string,
  now: number = Date.now()
): { accounts: Record<string, UserAccount>; account: UserAccount; loginEvent: UsageEvent } {
  const email = normalizeEmail(rawEmail);
  const existing = accounts[email];
  const account: UserAccount = existing
    ? {
        ...existing,
        role: isAdminEmail(email) ? 'admin' : existing.role,
        lastLoginAt: now,
        lastActiveAt: now,
      }
    : createUserAccount(email, now);

  const nextAccounts = { ...accounts, [email]: account };
  const loginEvent: UsageEvent = {
    id: `ev-login-${now}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    date: formatIsoDate(new Date(now)),
    userEmail: email,
    type: 'login',
  };

  return { accounts: nextAccounts, account, loginEvent };
}

export async function loadUserState(rawEmail: string): Promise<UserPersistedState> {
  const keys = userKeys(rawEmail);
  try {
    const [profileRaw, mealsRaw, weightsRaw, llmRaw] = await Promise.all([
      AsyncStorage.getItem(keys.PROFILE),
      AsyncStorage.getItem(keys.MEALS),
      AsyncStorage.getItem(keys.WEIGHTS),
      AsyncStorage.getItem(keys.LLM_SETTINGS),
    ]);

    // If this user has no scoped data yet, check legacy single-user keys once
    const [legacyProfileRaw, legacyMealsRaw, legacyWeightsRaw, legacyLlmRaw] =
      !profileRaw && !mealsRaw
        ? await Promise.all([
            AsyncStorage.getItem(GLOBAL_KEYS.LEGACY_PROFILE),
            AsyncStorage.getItem(GLOBAL_KEYS.LEGACY_MEALS),
            AsyncStorage.getItem(GLOBAL_KEYS.LEGACY_WEIGHTS),
            AsyncStorage.getItem(GLOBAL_KEYS.LEGACY_LLM_SETTINGS),
          ])
        : [null, null, null, null];

    const finalProfileRaw = profileRaw ?? legacyProfileRaw;
    const finalMealsRaw = mealsRaw ?? legacyMealsRaw;
    const finalWeightsRaw = weightsRaw ?? legacyWeightsRaw;
    const finalLlmRaw = llmRaw ?? legacyLlmRaw;

    const profile: UserProfile = finalProfileRaw
      ? { ...DEFAULT_PROFILE, ...(JSON.parse(finalProfileRaw) as Partial<UserProfile>) }
      : DEFAULT_PROFILE;

    const meals: MealEntry[] = finalMealsRaw ? (JSON.parse(finalMealsRaw) as MealEntry[]) : [];
    const weights: WeightLogEntry[] = finalWeightsRaw
      ? (JSON.parse(finalWeightsRaw) as WeightLogEntry[])
      : [];

    const savedLlm = finalLlmRaw ? (JSON.parse(finalLlmRaw) as Partial<LlmSettings>) : null;
    const resolvedModel =
      savedLlm?.model && !DEPRECATED_GEMINI_MODELS.has(savedLlm.model.trim())
        ? savedLlm.model
        : DEFAULT_LLM_SETTINGS.model;

    const llmSettings: LlmSettings = savedLlm
      ? {
          ...DEFAULT_LLM_SETTINGS,
          ...savedLlm,
          model: resolvedModel,
          apiKey: savedLlm.apiKey?.trim() ? savedLlm.apiKey : DEFAULT_LLM_SETTINGS.apiKey,
        }
      : DEFAULT_LLM_SETTINGS;

    // Clear legacy keys after migrating once so other accounts start clean
    if (legacyProfileRaw || legacyMealsRaw || legacyWeightsRaw) {
      await Promise.all([
        AsyncStorage.setItem(keys.PROFILE, JSON.stringify(profile)),
        AsyncStorage.setItem(keys.MEALS, JSON.stringify(meals)),
        AsyncStorage.setItem(keys.WEIGHTS, JSON.stringify(weights)),
        AsyncStorage.removeItem(GLOBAL_KEYS.LEGACY_PROFILE),
        AsyncStorage.removeItem(GLOBAL_KEYS.LEGACY_MEALS),
        AsyncStorage.removeItem(GLOBAL_KEYS.LEGACY_WEIGHTS),
        AsyncStorage.removeItem(GLOBAL_KEYS.LEGACY_LLM_SETTINGS),
      ]);
    }

    return { profile, meals, weights, llmSettings };
  } catch {
    return {
      profile: DEFAULT_PROFILE,
      meals: [],
      weights: [],
      llmSettings: DEFAULT_LLM_SETTINGS,
    };
  }
}

export async function saveUserProfile(email: string, profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(userKeys(email).PROFILE, JSON.stringify(profile));
}

export async function saveUserMeals(email: string, meals: MealEntry[]): Promise<void> {
  await AsyncStorage.setItem(userKeys(email).MEALS, JSON.stringify(meals));
}

export async function saveUserWeights(email: string, weights: WeightLogEntry[]): Promise<void> {
  await AsyncStorage.setItem(userKeys(email).WEIGHTS, JSON.stringify(weights));
}

export async function saveUserLlmSettings(email: string, settings: LlmSettings): Promise<void> {
  await AsyncStorage.setItem(userKeys(email).LLM_SETTINGS, JSON.stringify(settings));
}

export async function persistNutritionCache(): Promise<void> {
  const snapshot = exportNutritionCache();
  await AsyncStorage.setItem(GLOBAL_KEYS.NUTRITION_CACHE, JSON.stringify(snapshot));
}
