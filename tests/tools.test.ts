import { describe, expect, it } from 'vitest';
import { FEATURED_LIMIT, FEATURED_TOOL_IDS, TOOLS, featuredTools, iconFor, toolHref, toolsFor } from '../src/lib/tools';
import { buildNav } from '../src/lib/nav';
import { LOCALES, altPath, t } from '../src/lib/i18n';
import { ZONES } from '../src/lib/worldclock';

describe('tool registry', () => {
  it('has unique ids and every tool is available in zh', () => {
    const ids = TOOLS.map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const tool of TOOLS) expect(tool.locales).toContain('zh');
  });
  it('builds locale-aware hrefs', () => {
    expect(toolHref('severance', 'en')).toBe('/en/tools/severance/');
    expect(toolHref('severance', 'zh')).toBe('/zh-tw/tools/severance/');
  });
  it('toolsFor excludes tools lacking the locale', () => {
    for (const l of LOCALES) for (const tool of toolsFor(l)) expect(tool.locales).toContain(l);
    expect(toolsFor('zh').length).toBe(TOOLS.length);
  });
  it('registers the labor calculators and planners', () => {
    expect(TOOLS.filter((x) => x.group === 'labor').map((x) => x.id)).toEqual(['annual-leave', 'severance', 'overtime', 'unemployment-benefit', 'maternity-benefits','paycheck','leave-planner']);
  });
  it('has name and desc strings for every tool in every locale', () => {
    for (const l of LOCALES) for (const tool of toolsFor(l)) {
      const item = (t(l).tools.items as Record<string, { name: string; desc: string }>)[tool.id];
      expect(item?.name).toBeTruthy();
      expect(item?.desc).toBeTruthy();
    }
  });
  it('nav tools links all resolve to a registry href', () => {
    for (const l of LOCALES) {
      const hrefs = new Set(toolsFor(l).map((x) => toolHref(x.id, l)));
      const tools = buildNav([], l).find((n) => n.href === (l === 'en' ? '/en/tools/' : '/zh-tw/tools/'))!;
      for (const g of tools.groups) for (const link of g.links) {
        if (link.href.endsWith('/birth-compare/')) continue;
        expect(hrefs.has(link.href)).toBe(true);
      }
    }
  });
  it('altPath maps every registered tool both ways', () => {
    for (const tool of TOOLS) {
      expect(altPath(toolHref(tool.id, 'zh'), 'en')).toBe(toolHref(tool.id, 'en'));
      expect(altPath(toolHref(tool.id, 'en'), 'zh')).toBe(toolHref(tool.id, 'zh'));
    }
  });
});

describe('converter, file and travel tools', () => {
  it('registers area, text-stats and world-clock in their groups', () => {
    const group = (id: string) => TOOLS.find((x) => x.id === id)?.group;
    expect(group('area')).toBe('convert');
    expect(group('text-stats')).toBe('file');
    expect(group('world-clock')).toBe('travel');
    expect(group('image-convert')).toBe('file');
  });
  it('names every world-clock zone in every locale', () => {
    for (const l of LOCALES) for (const z of ZONES) expect(t(l).worldClock.cities[z]).toBeTruthy();
  });
  it('shows every tool group with at least one link in the nav', () => {
    for (const l of LOCALES) {
      const tools = buildNav([], l).find((n) => n.href === (l === 'en' ? '/en/tools/' : '/zh-tw/tools/'))!;
      for (const g of tools.groups) { expect(g.title).toBeTruthy(); expect(g.links.length).toBeGreaterThan(0); }
    }
  });
});

describe('homepage featured tools', () => {
  it('lists only registered, unique ids within the limit', () => {
    const ids = new Set(TOOLS.map((x) => x.id));
    for (const id of FEATURED_TOOL_IDS) expect(ids.has(id)).toBe(true);
    expect(new Set(FEATURED_TOOL_IDS).size).toBe(FEATURED_TOOL_IDS.length);
    expect(FEATURED_TOOL_IDS.length).toBeLessThanOrEqual(FEATURED_LIMIT);
  });
  it('keeps priority order and respects the locale', () => {
    for (const l of LOCALES) {
      const got = featuredTools(l).map((x) => x.id);
      expect(got.length).toBeGreaterThan(0);
      expect(got).toEqual(FEATURED_TOOL_IDS.filter((id) => toolsFor(l).some((x) => x.id === id)));
    }
  });
  it('has an icon for every tool', () => {
    for (const tool of TOOLS) expect(iconFor(tool.id)).toBeTruthy();
  });
});

describe('zh home tool band', () => {
  it('keeps the birth-compare link available for the reserved slot', async () => {
    const { BIRTH_COMPARE_LINK } = await import('../src/lib/nav');
    expect(BIRTH_COMPARE_LINK.href).toBe('/zh-tw/tools/birth-compare/');
  });
});
