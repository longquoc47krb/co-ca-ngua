import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MAPS, RULE_PRESETS, THEMES } from '../src';
import { mapSchema, ruleSchema, themeSchema } from '../src/schema';

describe('content pack', () => {
  it('mọi bản đồ, luật, theme đúng schema', () => {
    for (const m of Object.values(MAPS)) mapSchema.parse(m);
    for (const r of Object.values(RULE_PRESETS)) ruleSchema.parse(r);
    for (const t of Object.values(THEMES)) themeSchema.parse(t);
  });

  it('mọi Asset ID trong theme đều đã có asset request', () => {
    const { requests } = JSON.parse(readFileSync(new URL('../../../docs/assets/ASSET_REQUESTS.json', import.meta.url), 'utf8'));
    const known = new Set(requests.map((r: { id: string }) => r.id));
    for (const t of Object.values(THEMES)) for (const id of Object.values(t.assets)) expect(known).toContain(id);
  });
});
