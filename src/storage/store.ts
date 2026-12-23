import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PROFILE } from '../core/metabolism';
import { exportNutritionCache, hydrateNutritionCache } from '../core/nutritionDb';
import { DEFAULT_LLM_SETTINGS } from '../core/photoAnalyzer';
import { LlmSettings, MealEntry, NutritionPer100g, UserProfile, WeightLogEntry } from '../types';

const KEYS = {
  PROFILE: 'calpalx:profile:v1',
  MEALS: 'calpalx:meals:v1',
  WEIGHTS: 'calpalx:weights:v1',
  LLM_SETTINGS: 'calpalx:llm_settings:v1',
  NUTRITION_CACHE: 'calpalx:nutrition_cache:v1',
};

export interface PersistedState {
  profile: UserProfile;
  meals: MealEntry[];
  weights: WeightLogEntry[];
  llmSettings: LlmSettings;
}

export async function loadAppState(): Promise<PersistedState> {
  try {
    const [profileRaw, mealsRaw, weightsRaw, llmRaw, cacheRaw] = await Promise.all([
      AsyncStorage.getItem(KEYS.PROFILE),
      AsyncStorage.getItem(KEYS.MEALS),
      AsyncStorage.getItem(KEYS.WEIGHTS),
      AsyncStorage.getItem(KEYS.LLM_SETTINGS),
      AsyncStorage.getItem(KEYS.NUTRITION_CACHE),
    ]);

    if (cacheRaw) {
      const parsedCache = JSON.parse(cacheRaw) as Record<string, NutritionPer100g>;
      hydrateNutritionCache(parsedCache);
    }

    const profile: UserProfile = profileRaw
      ? { ...DEFAULT_PROFILE, ...(JSON.parse(profileRaw) as Partial<UserProfile>) }
      : DEFAULT_PROFILE;

    const meals: MealEntry[] = mealsRaw ? (JSON.parse(mealsRaw) as MealEntry[]) : [];
    const weights: WeightLogEntry[] = weightsRaw ? (JSON.parse(weightsRaw) as WeightLogEntry[]) : [];
    const DEPRECATED_GEMINI_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash']);
    const savedLlm = llmRaw ? (JSON.parse(llmRaw) as Partial<LlmSettings>) : null;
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

export async function saveProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export async function saveMeals(meals: MealEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.MEALS, JSON.stringify(meals));
}

export async function saveWeights(weights: WeightLogEntry[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.WEIGHTS, JSON.stringify(weights));
}

export async function saveLlmSettings(settings: LlmSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.LLM_SETTINGS, JSON.stringify(settings));
}

export async function persistNutritionCache(): Promise<void> {
  const snapshot = exportNutritionCache();
  await AsyncStorage.setItem(KEYS.NUTRITION_CACHE, JSON.stringify(snapshot));
}
