import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TOOLS, TOOL_GROUP_ORDER, type ToolGroup } from '../src/lib/tools';
import { t } from '../src/lib/i18n';

// Hand-written tool lists (tools.description, the home Hero, the root index card) must mention every tool group.
// Adding a group to the registry without updating this map and the wording fails these tests.
const GROUP_KEYWORDS: Record<ToolGroup, { zh: RegExp; en: RegExp }> = {
  labor: { zh: /勞工/, en: /labor/i },
  life: { zh: /計算機/, en: /calculator/i },
  convert: { zh: /換算/, en: /convert|unit/i },
  file: { zh: /文字|圖片|QR/, en: /text|image|QR/i },
  travel: { zh: /世界時鐘/, en: /world clock/i },
};

const groups = [...new Set(TOOLS.map((x) => x.group))];

function rootCard(): string {
  const src = readFileSync('src/pages/index.astro', 'utf8');
  const m = /\{ art: 'tools'.*\}/.exec(src);
  if (!m) throw new Error('root index card for the tools not found');
  return m[0];
}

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
  it('the home Hero (zh) mentions every group', () => {
    const hero = readFileSync('src/components/home/Hero.astro', 'utf8');
    for (const g of groups) expect(hero, `Hero lacks ${g}`).toMatch(GROUP_KEYWORDS[g].zh);
  });
  it('the root index card for the tools mentions every group (zh and en)', () => {
    const card = rootCard();
    for (const g of groups) {
      expect(card, `root card lacks ${g}`).toMatch(GROUP_KEYWORDS[g].zh);
      expect(card, `root card lacks ${g}`).toMatch(GROUP_KEYWORDS[g].en);
    }
  });
});
