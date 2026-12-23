import { LlmProvider, LlmSettings, PhotoScanResult, ScannedFoodItem } from '../types';
import { buildScannedFoodItem, groundFoodNutrition, sumMealTotals } from './nutritionDb';

export interface ProviderPreset {
  id: LlmProvider;
  label: string;
  defaultModel: string;
  freeTierInfo: string;
  keyUrl: string;
}

export const FREE_LLM_PROVIDERS: Record<LlmProvider, ProviderPreset> = {
  gemini: {
    id: 'gemini',
    label: 'Google Gemini (Free Tier)',
    defaultModel: 'gemini-2.5-flash',
    freeTierInfo: 'Best accuracy • Free API key at aistudio.google.com',
    keyUrl: 'https://aistudio.google.com/apikey',
  },
  groq: {
    id: 'groq',
    label: 'Groq Vision (Free Tier)',
    defaultModel: 'meta-llama/llama-4-scout-17b-16e-instruct',
    freeTierInfo: 'Ultra-fast • Free API key at console.groq.com',
    keyUrl: 'https://console.groq.com/keys',
  },
  openrouter: {
    id: 'openrouter',
    label: 'OpenRouter (:free models)',
    defaultModel: 'google/gemini-2.0-flash-exp:free',
    freeTierInfo: 'Free multimodal router • openrouter.ai/keys',
    keyUrl: 'https://openrouter.ai/keys',
  },
};

const ENV_GEMINI_API_KEY =
  typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_GEMINI_API_KEY
    ? process.env.EXPO_PUBLIC_GEMINI_API_KEY.trim()
    : '';

export const DEFAULT_LLM_SETTINGS: LlmSettings = {
  provider: 'gemini',
  apiKey: ENV_GEMINI_API_KEY,
  model: FREE_LLM_PROVIDERS.gemini.defaultModel,
  usdaApiKey: '',
};

/**
 * Ultra-compact vision prompt (~88 tokens) designed to maximize accuracy while
 * minimizing token burn on free-tier LLMs.
 *
 * Accuracy trick: the model ONLY detects components, estimates edible grams using
 * plate/utensil cues, and flags hidden cooking oils/sauces. Calorie & macro math is
 * then deterministically grounded against USDA FoodData Central & Open Food Facts.
 */
export const COMPACT_VISION_PROMPT = `Identify every food component in this meal photo. Use plate/bowl/utensil size to estimate edible weight in grams accurately. Always include hidden calories (cooking oil sheen, butter, dressings, sauces) as separate items with h:true. Use simple generic USDA food names.
Return ONLY compact JSON:
{"m":"short meal title","i":[{"n":"generic food name","g":150,"p":"grilled|fried|steamed|raw|baked","h":false,"c":0.92,"k":165}]}
Keys: m=title, i=items, n=name, g=grams, p=prep, h=hidden fat/sauce, c=confidence 0-1, k=fallback kcal/100g.`;

export interface RawVisionItem {
  n: string;
  g: number;
  p?: string;
  h?: boolean;
  c?: number;
  k?: number;
}

export interface RawVisionPayload {
  m?: string;
  i: RawVisionItem[];
}

/**
 * Parses compact JSON output from any vision LLM, handling markdown fences or minor wrapping text.
 */
export function parseCompactVisionJson(rawText: string): RawVisionPayload {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;

  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    throw new Error('Model response did not contain a valid JSON object.');
  }

  const parsed = JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Partial<RawVisionPayload> & {
    mealTitle?: string;
    items?: Array<Record<string, unknown>>;
  };

  const rawItems = Array.isArray(parsed.i)
    ? parsed.i
    : Array.isArray(parsed.items)
      ? parsed.items.map((x) => ({
          n: String(x.n ?? x.name ?? ''),
          g: Number(x.g ?? x.grams ?? 100),
          p: x.p ? String(x.p) : undefined,
          h: Boolean(x.h ?? x.isHiddenCalorie ?? false),
          c: Number(x.c ?? x.confidence ?? 0.88),
          k: Number(x.k ?? x.kcalPer100g ?? 150),
        }))
      : [];

  const validItems = rawItems
    .filter((item) => item && typeof item.n === 'string' && item.n.trim().length > 0)
    .map((item) => ({
      n: item.n.trim(),
      g: Math.max(1, Math.min(2500, Math.round(Number(item.g) || 100))),
      p: item.p ? String(item.p).trim() : undefined,
      h: Boolean(item.h),
      c: Math.max(0.1, Math.min(1, Number(item.c) || 0.88)),
      k: Number.isFinite(Number(item.k)) ? Number(item.k) : undefined,
    }));

  if (validItems.length === 0) {
    throw new Error('No food items were detected in the image.');
  }

  return {
    m: (parsed.m ?? parsed.mealTitle ?? 'Scanned Meal').trim() || 'Scanned Meal',
    i: validItems,
  };
}

/**
 * Strips any `data:image/...;base64,` prefix so both native and web image pickers send clean base64.
 */
export function stripDataUriPrefix(rawBase64: string): string {
  const commaIdx = rawBase64.indexOf(',');
  if (rawBase64.startsWith('data:') && commaIdx !== -1) {
    return rawBase64.slice(commaIdx + 1).trim();
  }
  return rawBase64.trim();
}

/**
 * Calls Google Gemini Free Tier REST API directly from device (no paid proxy server needed).
 * Uses the `x-goog-api-key` header so both new `AQ.` auth keys and legacy `AIza` keys work.
 */
async function callGeminiVision(
  base64Jpeg: string,
  settings: LlmSettings
): Promise<{ text: string; tokensUsed: number }> {
  const model = settings.model || FREE_LLM_PROVIDERS.gemini.defaultModel;
  const cleanBase64 = stripDataUriPrefix(base64Jpeg);
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.1,
    maxOutputTokens: 420,
    responseMimeType: 'application/json',
  };
  // Disable thinking tokens on Gemini 2.5 Flash to keep token usage ultra-low and fast
  if (model.includes('2.5')) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const body = {
    contents: [
      {
        parts: [
          { text: COMPACT_VISION_PROMPT },
          {
            inline_data: {
              mime_type: 'image/jpeg',
              data: cleanBase64,
            },
          },
        ],
      },
    ],
    generationConfig,
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': settings.apiKey.trim(),
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { totalTokenCount?: number };
  };

  const text = json.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const tokensUsed = json.usageMetadata?.totalTokenCount ?? 360;
  return { text, tokensUsed };
}

/**
 * Calls OpenAI-compatible free vision endpoints (Groq or OpenRouter).
 */
async function callOpenAiCompatibleVision(
  base64Jpeg: string,
  settings: LlmSettings
): Promise<{ text: string; tokensUsed: number }> {
  const isGroq = settings.provider === 'groq';
  const endpoint = isGroq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://openrouter.ai/api/v1/chat/completions';

  const model =
    settings.model ||
    (isGroq ? FREE_LLM_PROVIDERS.groq.defaultModel : FREE_LLM_PROVIDERS.openrouter.defaultModel);

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${settings.apiKey.trim()}`,
  };
  if (!isGroq) {
    headers['HTTP-Referer'] = 'https://github.com/CalPalX';
    headers['X-Title'] = 'CalPalX';
  }

  const body = {
    model,
    temperature: 0.1,
    max_tokens: 360,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: COMPACT_VISION_PROMPT },
          {
            type: 'image_url',
            image_url: {
              url: `data:image/jpeg;base64,${stripDataUriPrefix(base64Jpeg)}`,
              detail: 'low',
            },
          },
        ],
      },
    ],
  };

  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`${isGroq ? 'Groq' : 'OpenRouter'} API (${res.status}): ${errText.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { total_tokens?: number };
  };

  const text = json.choices?.[0]?.message?.content ?? '';
  const tokensUsed = json.usage?.total_tokens ?? 380;
  return { text, tokensUsed };
}

/**
 * Grounds raw vision items against USDA & Open Food Facts deterministically.
 */
export async function groundVisionPayload(
  payload: RawVisionPayload,
  options?: { usdaApiKey?: string; allowNetwork?: boolean }
): Promise<ScannedFoodItem[]> {
  const groundedItems = await Promise.all(
    payload.i.map(async (raw, idx) => {
      const { per100g, matchScore } = await groundFoodNutrition(raw.n, {
        usdaApiKey: options?.usdaApiKey,
        fallbackKcalPer100g: raw.k,
        allowNetwork: options?.allowNetwork ?? true,
      });

      const combinedConfidence = Math.round(((raw.c ?? 0.9) * 0.6 + matchScore * 0.4) * 100) / 100;
      return buildScannedFoodItem({
        id: `scan-${Date.now()}-${idx}`,
        name: raw.n,
        grams: raw.g,
        per100g,
        prepMethod: raw.p,
        isHiddenCalorie: raw.h,
        confidence: combinedConfidence,
      });
    })
  );

  return groundedItems;
}

/**
 * Interactive 0-token demo sample (grounded in real USDA data) used only when no free API key
 * has been pasted yet so the user can immediately experience and verify the full workflow.
 */
export async function buildOfflineDemoScan(): Promise<PhotoScanResult> {
  const demoPayload: RawVisionPayload = {
    m: 'Grilled Chicken Rice Bowl (Demo)',
    i: [
      { n: 'grilled chicken breast', g: 165, p: 'grilled', h: false, c: 0.95, k: 165 },
      { n: 'white rice', g: 180, p: 'steamed', h: false, c: 0.94, k: 130 },
      { n: 'steamed broccoli', g: 95, p: 'steamed', h: false, c: 0.96, k: 35 },
      { n: 'olive oil', g: 10, p: 'grilled', h: true, c: 0.88, k: 884 },
    ],
  };

  const items = await groundVisionPayload(demoPayload, { allowNetwork: false });
  const { totalCalories, totalMacros, groundedRatio } = sumMealTotals(items);

  return {
    mealTitle: demoPayload.m!,
    items,
    totalCalories,
    totalMacros,
    tokensUsed: 0,
    groundedRatio,
    providerUsed: 'Offline USDA Demo (Add free Gemini/Groq key in Goal tab for live photo AI)',
    usedDemoFallback: true,
    notes:
      'Demo mode used 0 tokens. Add your free Gemini or Groq API key in Goal & Settings to analyze your own photos.',
  };
}

/**
 * Full 1-photo calorie analysis pipeline:
 * Compressed photo -> Minimal prompt on Free Vision LLM -> Deterministic USDA/OFF grounding.
 */
export async function analyzeMealPhoto(
  base64Jpeg: string,
  settings: LlmSettings
): Promise<PhotoScanResult> {
  if (!settings.apiKey.trim()) {
    return buildOfflineDemoScan();
  }

  const visionResult =
    settings.provider === 'gemini'
      ? await callGeminiVision(base64Jpeg, settings)
      : await callOpenAiCompatibleVision(base64Jpeg, settings);

  const payload = parseCompactVisionJson(visionResult.text);
  const items = await groundVisionPayload(payload, {
    usdaApiKey: settings.usdaApiKey,
    allowNetwork: true,
  });

  const { totalCalories, totalMacros, groundedRatio } = sumMealTotals(items);

  return {
    mealTitle: payload.m || 'Scanned Meal',
    items,
    totalCalories,
    totalMacros,
    tokensUsed: visionResult.tokensUsed,
    groundedRatio,
    providerUsed: `${FREE_LLM_PROVIDERS[settings.provider].label} • ${settings.model}`,
    usedDemoFallback: false,
  };
}
