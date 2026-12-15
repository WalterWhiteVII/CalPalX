import { beforeEach, describe, expect, it } from 'vitest';
import {
  buildScannedFoodItem,
  clearNutritionCache,
  computeItemNutrition,
  findLocalUsdaMatch,
  groundFoodNutrition,
  recalcItemGrams,
  searchLocalFoods,
  sumMealTotals,
} from './nutritionDb';

describe('nutritionDb deterministic USDA grounding', () => {
  beforeEach(() => {
    clearNutritionCache();
  });

  it('matches common foods instantaneously against the bundled USDA table (0 tokens)', () => {
    const chicken = findLocalUsdaMatch('grilled chicken breast');
    expect(chicken).not.toBeNull();
    expect(chicken?.entry.calories).toBe(165);
    expect(chicken?.entry.proteinG).toBe(31);
    expect(chicken?.entry.source).toBe('usda_local');

    const oil = findLocalUsdaMatch('olive oil');
    expect(oil?.entry.calories).toBe(884);
  });

  it('computes exact scaled calories and macros for any gram weight', () => {
    const chicken = findLocalUsdaMatch('grilled chicken breast')!.entry;
    // 150g of 165 kcal/100g = 247.5 -> 248 kcal
    const scaled = computeItemNutrition(chicken, 150);
    expect(scaled.calories).toBe(248);
    expect(scaled.macros.proteinG).toBe(46.5);
  });

  it('recalculates item calories cleanly when user tweaks gram portion', () => {
    const rice = findLocalUsdaMatch('white rice')!.entry;
    const item = buildScannedFoodItem({
      id: '1',
      name: 'steamed rice',
      grams: 200,
      per100g: rice,
    });
    expect(item.calories).toBe(260);

    const halved = recalcItemGrams(item, 100);
    expect(halved.calories).toBe(130);
    expect(halved.grams).toBe(100);
  });

  it('falls back gracefully when offline and food is unknown', async () => {
    const result = await groundFoodNutrition('exotic dragonfruit souffle', {
      allowNetwork: false,
      fallbackKcalPer100g: 210,
    });
    expect(result.per100g.source).toBe('llm_fallback');
    expect(result.per100g.calories).toBe(210);
  });

  it('tracks groundedRatio across USDA and fallback items', async () => {
    const usdaChicken = (await groundFoodNutrition('chicken breast', { allowNetwork: false })).per100g;
    const fallbackItem = (
      await groundFoodNutrition('mystery sauce', { allowNetwork: false, fallbackKcalPer100g: 100 })
    ).per100g;

    const totals = sumMealTotals([
      buildScannedFoodItem({ id: 'a', name: 'chicken', grams: 200, per100g: usdaChicken }), // 330 kcal USDA
      buildScannedFoodItem({ id: 'b', name: 'mystery', grams: 100, per100g: fallbackItem }), // 100 kcal fallback
    ]);

    expect(totals.totalCalories).toBe(430);
    expect(totals.groundedRatio).toBeCloseTo(330 / 430, 2);
  });

  it('returns fast local search matches for 0-token manual add', () => {
    const matches = searchLocalFoods('salmon');
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].name.toLowerCase()).toContain('salmon');
  });
});
