import { describe, expect, it } from 'vitest';
import { COUNTIES } from '../src/lib/schema';
import { COUNTY_SLUGS, MAIN_CITIES, NAV, TOOL_LINKS, buildNav, countyFromSlug } from '../src/lib/nav';
import { toolsFor } from '../src/lib/tools';

describe('county slugs', () => {
  it('covers every county with a unique ASCII slug', () => {
    const slugs = COUNTIES.map((c) => COUNTY_SLUGS[c]);
    expect(new Set(slugs).size).toBe(COUNTIES.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z-]+$/);
  });
  it('round-trips and rejects unknown slugs', () => {
    expect(countyFromSlug(COUNTY_SLUGS['臺北市'])).toBe('臺北市');
    expect(countyFromSlug('nope')).toBeNull();
    expect(countyFromSlug('constructor')).toBeNull();
  });
  it('lists six main cities', () => {
    expect(MAIN_CITIES).toHaveLength(6);
  });
});

describe('NAV', () => {
  it('lists only sections that have content, in order', () => {
    expect(NAV.map((n) => n.label)).toEqual(['補助查詢', '工具與試算', '關於本站']);
  });
  it('uses only ASCII, root-relative internal hrefs', () => {
    for (const item of NAV) for (const g of item.groups) for (const l of g.links) {
      if (!l.external) expect(l.href).toMatch(/^\/[A-Za-z0-9\-_/?=&#]*$/);
    }
  });
  it('has links in every group and no placeholder sections', () => {
    for (const item of NAV) {
      expect(item.groups.length).toBeGreaterThan(0);
      for (const g of item.groups) expect(g.links.length).toBeGreaterThan(0);
    }
  });

});

describe('buildNav', () => {
  it('omits the 情境規劃 group when no known plan exists', () => {
    const titles = buildNav(['sample-birth']).flatMap((n) => n.groups.map((g) => g.title));
    expect(titles).not.toContain('情境規劃');
  });
  it('lists the birth plan link when that plan exists', () => {
    const links = buildNav(['birth']).flatMap((n) => n.groups.flatMap((g) => g.links.map((l) => l.href)));
    expect(links).toContain('/zh-tw/plan/birth/');
  });
});

describe('buildNav: laid-off', () => {
  it('lists the laid-off plan link when that plan exists', () => {
    const links = buildNav(['birth', 'laid-off']).flatMap((n) => n.groups.flatMap((g) => g.links.map((l) => l.href)));
    expect(links).toContain('/zh-tw/plan/laid-off/');
  });
});

describe('TOOL_LINKS', () => {
  it('flattens every link of the tools menu, all under /zh-tw/tools/', () => {
    const tools = NAV.find((n) => n.href === '/zh-tw/tools/')!;
    expect(TOOL_LINKS).toEqual(tools.groups.flatMap((g) => g.links));
    expect(TOOL_LINKS.length).toBeGreaterThan(0);
    for (const l of TOOL_LINKS) expect(l.href.startsWith('/zh-tw/tools/')).toBe(true);
  });
});

describe('buildNav en', () => {
  it('has the same menus as Chinese, all pointing at /en/', () => {
    const nav = buildNav(['birth', 'laid-off'], 'en', true);
    expect(nav.map((n) => n.label)).toEqual(['Subsidies', 'Tools & calculators', 'Travel guides', 'About']);
    const zh = buildNav(['birth', 'laid-off'], 'zh', true);
    for (const [i, item] of nav.entries()) {
      expect(item.groups.map((g) => g.links.length)).toEqual(zh[i]!.groups.map((g) => g.links.length));
      for (const l of item.groups.flatMap((g) => g.links)) {
        expect(l.href).not.toContain('/zh-tw/');
        expect(`${l.label}${l.desc ?? ''}`).not.toMatch(/\p{Script=Han}/u);
      }
    }
    const tools = nav[1]!.groups.flatMap((g) => g.links);
    expect(tools).toHaveLength(toolsFor('en').length + 1); // plus the birth subsidy comparison
  });
  it('About links to /en/about/, /en/privacy/ and the external issue tracker', () => {
    const about = buildNav([], 'en').at(-1)!;
    const links = about.groups.flatMap((g) => g.links);
    expect(links.map((l) => l.href)).toEqual(['/en/about/', 'https://github.com/tmwf1475/nowgist/issues', '/en/privacy/']);
    expect(links.filter((l) => l.external).map((l) => l.href)).toEqual(['https://github.com/tmwf1475/nowgist/issues']);
    for (const l of links) expect(l.label).not.toMatch(/\p{Script=Han}/u);
  });
  it('zh default is unchanged', () => {
    expect(buildNav(['birth'], 'zh')).toEqual(buildNav(['birth']));
    expect(buildNav(['birth']).map((n) => n.label)).toEqual(['補助查詢', '工具與試算', '關於本站']);
  });
});
