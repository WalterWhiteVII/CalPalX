import AsyncStorage from '@react-native-async-storage/async-storage';
import { isAdminUsername, normalizeUsername } from '../core/auth';
import { DEFAULT_PROFILE } from '../core/metabolism';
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
  SESSION_USER: 'calpalx:session:email:v1', // keep same key so active sessions migrate cleanly
  ACCOUNTS: 'calpalx:accounts:v1',
  USAGE_EVENTS: 'calpalx:usage_events:v1',
  NUTRITION_CACHE: 'calpalx:nutrition_cache:v1',
  // Legacy single-user keys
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

function userKeys(rawUsername: string) {
  const uname = normalizeUsername(rawUsername);
  return {
    PROFILE: `calpalx:u:${uname}:profile:v1`,
    MEALS: `calpalx:u:${uname}:meals:v1`,
    WEIGHTS: `calpalx:u:${uname}:weights:v1`,
    LLM_SETTINGS: `calpalx:u:${uname}:llm_settings:v1`,
  };
}

export interface GlobalAuthState {
  currentUsername: string | null;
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
    const [sessionRaw, accountsRaw, eventsRaw, cacheRaw] = await Promise.all([
      AsyncStorage.getItem(GLOBAL_KEYS.SESSION_USER),
      AsyncStorage.getItem(GLOBAL_KEYS.ACCOUNTS),
      AsyncStorage.getItem(GLOBAL_KEYS.USAGE_EVENTS),
      AsyncStorage.getItem(GLOBAL_KEYS.NUTRITION_CACHE),
    ]);

    if (cacheRaw) {
      hydrateNutritionCache(JSON.parse(cacheRaw) as Record<string, NutritionPer100g>);
    }

    const rawAccounts = accountsRaw
      ? (JSON.parse(accountsRaw) as Record<string, Partial<UserAccount> & { email?: string }>)
      : {};

    // Normalize & migrate any older `email`-keyed accounts into `username`
    const accounts: Record<string, UserAccount> = {};
    for (const [k, raw] of Object.entries(rawAccounts)) {
      const uname = normalizeUsername(raw.username ?? raw.email ?? k);
      if (!uname) continue;
      accounts[uname] = {
        username: uname,
        pinHash: raw.pinHash ?? '',
        role: isAdminUsername(uname) ? 'admin' : raw.role ?? 'user',
        createdAt: raw.createdAt ?? Date.now(),
        lastLoginAt: raw.lastLoginAt ?? Date.now(),
        lastActiveAt: raw.lastActiveAt ?? Date.now(),
        uploadsUsed: raw.uploadsUsed ?? 0,
        uploadLimit: raw.uploadLimit ?? 5,
        totalMealsLogged: raw.totalMealsLogged ?? 0,
        totalTokensUsed: raw.totalTokensUsed ?? 0,
      };
    }

    const rawEvents = eventsRaw
      ? (JSON.parse(eventsRaw) as Array<Partial<UsageEvent> & { userEmail?: string }>)
      : [];
    const usageEvents: UsageEvent[] = rawEvents.map((ev) => ({
      id: ev.id ?? `ev-${Date.now()}`,
      timestamp: ev.timestamp ?? Date.now(),
      date: ev.date ?? '',
      username: normalizeUsername(ev.username ?? ev.userEmail ?? 'unknown'),
      type: ev.type ?? 'login',
      provider: ev.provider,
      model: ev.model,
      tokensUsed: ev.tokensUsed,
      groundedRatio: ev.groundedRatio,
      mealTitle: ev.mealTitle,
      sourceMethod: ev.sourceMethod,
      errorMessage: ev.errorMessage,
    }));

    const currentUsername = sessionRaw ? normalizeUsername(sessionRaw) : null;
    return { currentUsername, accounts, usageEvents };
  } catch {
    return {
      currentUsername: null,
      accounts: {},
      usageEvents: [],
    };
  }
}

export async function saveSessionUsername(username: string | null): Promise<void> {
  if (!username) {
    await AsyncStorage.removeItem(GLOBAL_KEYS.SESSION_USER);
  } else {
    await AsyncStorage.setItem(GLOBAL_KEYS.SESSION_USER, normalizeUsername(username));
  }
}

export async function saveAccounts(accounts: Record<string, UserAccount>): Promise<void> {
  await AsyncStorage.setItem(GLOBAL_KEYS.ACCOUNTS, JSON.stringify(accounts));
}

export async function saveUsageEvents(events: UsageEvent[]): Promise<void> {
  const trimmed = events.slice(-MAX_USAGE_EVENTS);
  await AsyncStorage.setItem(GLOBAL_KEYS.USAGE_EVENTS, JSON.stringify(trimmed));
}

export async function loadUserState(rawUsername: string): Promise<UserPersistedState> {
  const keys = userKeys(rawUsername);
  try {
    const [profileRaw, mealsRaw, weightsRaw, llmRaw] = await Promise.all([
      AsyncStorage.getItem(keys.PROFILE),
      AsyncStorage.getItem(keys.MEALS),
      AsyncStorage.getItem(keys.WEIGHTS),
      AsyncStorage.getItem(keys.LLM_SETTINGS),
    ]);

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

export async function saveUserProfile(username: string, profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(userKeys(username).PROFILE, JSON.stringify(profile));
}

export async function saveUserMeals(username: string, meals: MealEntry[]): Promise<void> {
  await AsyncStorage.setItem(userKeys(username).MEALS, JSON.stringify(meals));
}

export async function saveUserWeights(username: string, weights: WeightLogEntry[]): Promise<void> {
  await AsyncStorage.setItem(userKeys(username).WEIGHTS, JSON.stringify(weights));
}

export async function saveUserLlmSettings(username: string, settings: LlmSettings): Promise<void> {
  await AsyncStorage.setItem(userKeys(username).LLM_SETTINGS, JSON.stringify(settings));
}

export async function persistNutritionCache(): Promise<void> {
  const snapshot = exportNutritionCache();
  await AsyncStorage.setItem(GLOBAL_KEYS.NUTRITION_CACHE, JSON.stringify(snapshot));
}
