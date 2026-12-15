import { describe, expect, it } from 'vitest';
import {
  buildOfflineDemoScan,
  COMPACT_VISION_PROMPT,
  groundVisionPayload,
  parseCompactVisionJson,
} from './photoAnalyzer';

describe('photoAnalyzer low-token pipeline', () => {
  it('keeps the vision prompt ultra-compact to avoid burning tokens', () => {
    const wordCount = COMPACT_VISION_PROMPT.split(/\s+/).length;
    expect(wordCount).toBeLessThan(90);
  });

  it('parses fenced or raw compact JSON cleanly', () => {
    const raw = `\`\`\`json
{"m":"Salmon & Rice","i":[{"n":"grilled salmon","g":170,"p":"grilled","h":false,"c":0.95,"k":206},{"n":"olive oil","g":8,"p":"grilled","h":true,"c":0.85,"k":884}]}
\`\`\``;
    const parsed = parseCompactVisionJson(raw);
    expect(parsed.m).toBe('Salmon & Rice');
    expect(parsed.i).toHaveLength(2);
    expect(parsed.i[1].h).toBe(true);
    expect(parsed.i[1].g).toBe(8);
  });

  it('grounds parsed vision items deterministically into USDA calories', async () => {
    const parsed = parseCompactVisionJson(
      '{"m":"Eggs & Toast","i":[{"n":"boiled egg","g":100,"p":"boiled","h":false,"c":0.94,"k":999},{"n":"whole wheat bread","g":70,"p":"toasted","h":false,"c":0.9,"k":999}]}'
    );
    // Notice we gave bogus k:999 above — USDA grounding must override it with true USDA values!
    const items = await groundVisionPayload(parsed, { allowNetwork: false });
    expect(items[0].source).toBe('usda_local');
    expect(items[0].calories).toBe(155); // exact USDA boiled egg 100g, NOT 999
    expect(items[1].source).toBe('usda_local');
    expect(items[1].calories).toBe(Math.round(247 * 0.7));
  });

  it('produces a complete 0-token offline demo scan grounded 100% in USDA data', async () => {
    const demo = await buildOfflineDemoScan();
    expect(demo.usedDemoFallback).toBe(true);
    expect(demo.tokensUsed).toBe(0);
    expect(demo.groundedRatio).toBe(1);
    expect(demo.items.length).toBeGreaterThanOrEqual(4);
    expect(demo.items.some((i) => i.isHiddenCalorie)).toBe(true);
  });
});
