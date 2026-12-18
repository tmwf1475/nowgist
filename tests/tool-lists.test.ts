import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, TOOL_GROUP_ORDER, type ToolGroup } from '../src/lib/tools';
import { t } from '../src/lib/i18n';

// Hand-written tool lists (tools.description, the home Hero) must mention every tool group.
// Adding a group to the registry without updating this map and the wording fails these tests.
const GROUP_KEYWORDS: Record<ToolGroup, { zh: RegExp; en: RegExp }> = {
  labor: { zh: /勞工/, en: /labor/i },
  life: { zh: /計算機/, en: /calculator/i },
  convert: { zh: /換算/, en: /convert|unit/i },
  file: { zh: /文字|圖片|QR/, en: /text|image|QR/i },
  travel: { zh: /世界時鐘/, en: /world clock/i },
};

const groups = [...new Set(TOOLS.map((x) => x.group))];

describe('hand-written tool lists stay in step with the registry', () => {
  it('every registered group has keywords, and the group order lists exactly the registered groups', () => {
    for (const g of groups) expect(Object.keys(GROUP_KEYWORDS), `GROUP_KEYWORDS lacks "${g}"`).toContain(g);
    expect([...TOOL_GROUP_ORDER].sort()).toEqual([...groups].sort());
  });
  it('tools.description mentions every group (zh and en)', () => {
    for (const g of groups) {
      expect(t('zh').tools.description, `zh description lacks ${g}`).toMatch(GROUP_KEYWORDS[g].zh);
      expect(t('en').tools.description, `en description lacks ${g}`).toMatch(GROUP_KEYWORDS[g].en);
    }
  });
  it('the English tools description does not mention the planner or subsidy comparison', () => {
    expect(t('en').tools.description).not.toMatch(/planner|timeline|subsid|compar/i);
  });
  it('the home entry links (zh) mention every group', () => {
    const hero = readFileSync('src/components/home/Entries.astro', 'utf8');
    for (const g of groups) expect(hero, `Entries lacks ${g}`).toMatch(GROUP_KEYWORDS[g].zh);
  });
});
