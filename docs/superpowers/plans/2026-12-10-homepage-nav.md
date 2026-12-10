# Homepage, Navigation and Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a mega-menu header, a browser-side search, and a redesigned `/zh-tw/` homepage, plus the category, county, search and coming-soon pages they link to.

**Architecture:** Pure helper modules in `src/lib/` (search, nav data, scenarios, browse grouping) are unit-tested with vitest. Astro components (`Nav`, `SearchBox`) and pages consume them. Search runs in the browser over a build-time `search-index.json`. Menus are CSS-first (hover/focus) with a small script for click, Escape and mobile.

**Tech Stack:** Astro 7 (static, `trailingSlash: 'always'`), TypeScript, zod 4, vitest, Node 22 (`source ~/.nvm/nvm.sh && nvm use 22`).

**Spec:** `docs/superpowers/specs/2026-12-10-homepage-nav-design.md` (also read `2026-12-09-subsidy-site-design.md`).

## Global Constraints
- Static site only; no runtime server, no external search service; nothing typed by a visitor is sent or stored.
- Top-level menu items are real links; menus usable by keyboard and touch.
- Only links to external sites open a new tab (`target="_blank" rel="noopener"` plus an icon). Internal links open in the same tab.
- Coming-soon pages carry `<meta name="robots" content="noindex">` and explain, never an empty list.
- Internal URLs must be ASCII (the smoke link check compares raw paths): counties use ASCII slugs, never Chinese path segments.
- Do NOT touch `data/` or the eligibility engine logic. No new dependencies.
- Before opening any PR: `npm run validate && npm test && npm run build && npm run smoke -- dist` and `npm run typecheck` must pass.
- Branch for this work: `design/2026-12-10-homepage-nav` (already holds the spec). Commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; the PR description ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. Do NOT merge the PR.

## File Structure
- Create `src/lib/search.ts` — `SearchEntry`, `normalize`, `expandQuery`, `search`, `buildSearchIndex`.
- Create `src/lib/nav.ts` — `COUNTY_SLUGS`, `MAIN_CITIES`, `NAV` menu data.
- Create `src/lib/scenarios.ts` — `SCENARIOS`, `scenarioFields`.
- Create `src/lib/browse.ts` — `closingSoon`, `recentlyVerified`, `byCategory`, `byCounty`.
- Create `src/components/Nav.astro`, `src/components/SearchBox.astro`, `src/components/ComingSoon.astro`, `src/components/SubsidyList.astro`.
- Modify `src/layouts/Base.astro` (use `Nav`, add `noindex` prop, styles).
- Modify `src/pages/zh-tw/index.astro` (homepage), `src/pages/zh-tw/check.astro` (scenario prefill).
- Create pages: `src/pages/zh-tw/search-index.json.ts`, `search.astro`, `subsidies/index.astro`, `category/[key].astro`, `county/[slug].astro`, `news.astro`, `entertainment.astro`.
- Modify `src/lib/smoke.ts`, `scripts/smoke.ts` (new page and noindex checks).
- Tests: `tests/search.test.ts`, `tests/nav.test.ts`, `tests/scenarios.test.ts`, `tests/browse.test.ts`, extend `tests/smoke.test.ts`.

Fixtures for tests: `loadSubsidies('tests/fixtures/site', '2026-12-10')` returns `sample-rent` (category housing, county 臺北市, deadline 2026-12-31, lastVerified 2026-12-01) and `sample-senior`.

---

### Task 1: Search helpers

**Files:**
- Create: `src/lib/search.ts`
- Test: `tests/search.test.ts`

**Interfaces:**
- Produces:
  - `interface SearchEntry { id: string; name: string; agency: string; summary: string; category: Category; counties: string[]; keywords: string[] }`
  - `normalize(s: string): string`
  - `expandQuery(q: string): { original: string; synonyms: string[] }`
  - `search(entries: SearchEntry[], q: string, limit?: number): SearchEntry[]`
  - `buildSearchIndex(items: SubsidyView[]): SearchEntry[]`

- [ ] **Step 1: Write the failing test** — `tests/search.test.ts`

```ts
import { describe, expect, it } from 'vitest';
import { buildSearchIndex, expandQuery, normalize, search, type SearchEntry } from '../src/lib/search';
import { loadSubsidies } from '../src/lib/load';

const e = (o: Partial<SearchEntry>): SearchEntry => ({
  id: 'x', name: 'x', agency: '', summary: '', category: 'other', counties: [], keywords: [], ...o,
});

describe('normalize', () => {
  it('lowercases, NFKC-folds and drops whitespace', () => {
    expect(normalize(' ＡＢ c ')).toBe('abc');
  });
});

describe('expandQuery', () => {
  it('adds synonyms for everyday words', () => {
    expect(expandQuery('生小孩').synonyms).toContain('生育');
    expect(expandQuery('房租').synonyms).toContain('租金');
  });
  it('returns no synonyms for unknown words', () => {
    expect(expandQuery('火星').synonyms).toEqual([]);
  });
});

describe('search', () => {
  const entries = [
    e({ id: 'a', name: '生育津貼', summary: '新生兒家庭' }),
    e({ id: 'b', name: '育兒補助', summary: '生育後每月發給' }),
    e({ id: 'c', name: '租金補貼', keywords: ['住宅與租屋'] }),
  ];
  it('ranks name matches above summary matches', () => {
    expect(search(entries, '生育').map((x) => x.id)).toEqual(['a', 'b']);
  });
  it('finds entries through synonyms', () => {
    expect(search(entries, '生小孩').map((x) => x.id)).toEqual(['a', 'b']);
    expect(search(entries, '房租').map((x) => x.id)).toEqual(['c']);
  });
  it('returns nothing for an empty or unmatched query', () => {
    expect(search(entries, '')).toEqual([]);
    expect(search(entries, '火星')).toEqual([]);
  });
  it('honours the limit', () => {
    expect(search(entries, '生育', 1)).toHaveLength(1);
  });
});

describe('buildSearchIndex', () => {
  it('maps loaded subsidies to entries with category and county keywords', () => {
    const idx = buildSearchIndex(loadSubsidies('tests/fixtures/site', '2026-12-10'));
    const rent = idx.find((x) => x.id === 'sample-rent')!;
    expect(rent.keywords).toContain('住宅與租屋');
    expect(rent.keywords).toContain('臺北市');
    expect(rent.counties).toEqual(['臺北市']);
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/search.test.ts` → FAIL (module not found).

- [ ] **Step 3: Implement** — `src/lib/search.ts`

```ts
import type { SubsidyView } from './load';
import { CATEGORY_LABELS } from './labels';
import type { Category } from './schema';

export interface SearchEntry {
  id: string;
  name: string;
  agency: string;
  summary: string;
  category: Category;
  counties: string[];
  keywords: string[];
}

// everyday word -> terms that appear in the data
const SYNONYMS: Record<string, string[]> = {
  生小孩: ['生育'], 生孩子: ['生育'], 坐月子: ['生育'], 懷孕: ['生育', '孕婦'],
  房租: ['租金', '租屋'], 租房: ['租屋', '租金'], 買房: ['購屋', '住宅'],
  老人: ['長者', '老人'], 長輩: ['長者', '老人'], 阿公: ['長者'], 阿嬤: ['長者'],
  失業: ['失業', '求職'], 找工作: ['求職', '就業'],
  殘障: ['身心障礙'], 身障: ['身心障礙'],
  上學: ['就學', '學費'], 托兒: ['托育'], 帶小孩: ['托育', '育兒'],
};

export function normalize(s: string): string {
  return s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
}

export function expandQuery(q: string): { original: string; synonyms: string[] } {
  const original = normalize(q);
  const synonyms: string[] = [];
  for (const [word, terms] of Object.entries(SYNONYMS)) {
    if (original.includes(normalize(word))) {
      for (const t of terms) if (!synonyms.includes(normalize(t))) synonyms.push(normalize(t));
    }
  }
  return { original, synonyms };
}

function score(entry: SearchEntry, term: string, weight: number): number {
  if (term === '') return 0;
  if (normalize(entry.name).includes(term)) return 10 * weight;
  if (normalize(entry.agency).includes(term) || entry.keywords.some((k) => normalize(k).includes(term))) return 4 * weight;
  if (normalize(entry.summary).includes(term)) return 2 * weight;
  return 0;
}

export function search(entries: SearchEntry[], q: string, limit = Infinity): SearchEntry[] {
  const { original, synonyms } = expandQuery(q);
  if (original === '') return [];
  const scored = entries
    .map((entry) => {
      const best = Math.max(score(entry, original, 1), ...synonyms.map((t) => score(entry, t, 0.8)));
      return { entry, best };
    })
    .filter((x) => x.best > 0);
  scored.sort((a, b) => b.best - a.best || a.entry.name.localeCompare(b.entry.name, 'zh-Hant'));
  return scored.slice(0, limit).map((x) => x.entry);
}

export function buildSearchIndex(items: SubsidyView[]): SearchEntry[] {
  return items.map((s) => ({
    id: s.id,
    name: s.name,
    agency: s.agency,
    summary: s.summary,
    category: s.category,
    counties: s.eligibility.counties ?? [],
    keywords: [CATEGORY_LABELS[s.category], ...(s.eligibility.counties ?? [])],
  }));
}
```

- [ ] **Step 4: Run to verify pass** — `npx vitest run tests/search.test.ts` → PASS. If the tie-break assertion on `['a','b']` fails, check that name matches (weight 10) sort above summary matches (weight 2).

- [ ] **Step 5: Commit**

```bash
git add src/lib/search.ts tests/search.test.ts
git commit -m "feat: add search helpers with synonym expansion

Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Nav data, scenarios, browse helpers

**Files:**
- Create: `src/lib/nav.ts`, `src/lib/scenarios.ts`, `src/lib/browse.ts`
- Test: `tests/nav.test.ts`, `tests/scenarios.test.ts`, `tests/browse.test.ts`

**Interfaces:**
- Produces (`nav.ts`):
  - `COUNTY_SLUGS: Record<County, string>` (every county in `COUNTIES`, ASCII, unique)
  - `MAIN_CITIES: County[]` (the six: 臺北市, 新北市, 桃園市, 臺中市, 臺南市, 高雄市)
  - `countyFromSlug(slug: string): County | null`
  - `interface NavLink { label: string; href: string; desc?: string; external?: boolean; soon?: boolean }`, `interface NavGroup { title: string; links: NavLink[] }`, `interface NavItem { label: string; href: string; groups: NavGroup[]; soon?: boolean }`
  - `NAV: NavItem[]`
- Produces (`scenarios.ts`): `SCENARIOS: Record<string, { label: string; fields: Record<string, string>; note?: string }>`, `scenarioFields(key: string | null): { fields: Record<string, string>; note?: string }`
- Produces (`browse.ts`): `closingSoon(all, now, days = 30)`, `recentlyVerified(all, n = 6)`, `byCategory(all, key)`, `byCounty(all, county)` — all take/return `SubsidyView[]`.
- Consumes: `COUNTIES`, `Category` from `src/lib/schema.ts`; `CATEGORY_LABELS` from `src/lib/labels.ts`; `daysBetween` from `src/lib/dates.ts`.

- [ ] **Step 1: Write the failing tests**

`tests/nav.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { COUNTIES } from '../src/lib/schema';
import { COUNTY_SLUGS, MAIN_CITIES, NAV, countyFromSlug } from '../src/lib/nav';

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
  it('has the five top-level items in order', () => {
    expect(NAV.map((n) => n.label)).toEqual(['資格審查', '補助查詢', '時事新聞', '娛樂消息', '關於']);
  });
  it('uses only ASCII, root-relative internal hrefs', () => {
    for (const item of NAV) for (const g of item.groups) for (const l of g.links) {
      if (!l.external) expect(l.href).toMatch(/^\/[A-Za-z0-9\-_/?=&]*$/);
    }
  });
  it('marks news and entertainment as coming soon', () => {
    expect(NAV.find((n) => n.label === '時事新聞')!.soon).toBe(true);
    expect(NAV.find((n) => n.label === '娛樂消息')!.soon).toBe(true);
  });
});
```

`tests/scenarios.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { SCENARIOS, scenarioFields } from '../src/lib/scenarios';

describe('scenarioFields', () => {
  it('maps known scenarios to form fields', () => {
    expect(scenarioFields('senior').fields).toEqual({ age: '65' });
    expect(scenarioFields('employment').fields).toEqual({ status: 'jobseeker' });
    expect(scenarioFields('housing').fields).toEqual({ isRenting: 'yes' });
    expect(scenarioFields('student').fields).toEqual({ status: 'student' });
    expect(scenarioFields('family').fields).toEqual({ childCount: '1' });
  });
  it('gives disability a note and no fields', () => {
    const r = scenarioFields('disability');
    expect(r.fields).toEqual({});
    expect(r.note).toContain('手動確認');
  });
  it('ignores unknown, empty and prototype keys', () => {
    for (const k of [null, '', 'wizard', 'constructor', '__proto__']) {
      expect(scenarioFields(k)).toEqual({ fields: {} });
    }
  });
  it('keeps keys in sync with the nav shortcuts', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(['disability', 'employment', 'family', 'housing', 'senior', 'student']);
  });
});
```

`tests/browse.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { byCategory, byCounty, closingSoon, recentlyVerified } from '../src/lib/browse';
import { loadSubsidies } from '../src/lib/load';

const all = loadSubsidies('tests/fixtures/site', '2026-12-10');

describe('browse helpers', () => {
  it('closingSoon returns unexpired items due within the window', () => {
    expect(closingSoon(all, '2026-12-10', 30).map((s) => s.id)).toContain('sample-rent');
    expect(closingSoon(all, '2026-10-01', 30).map((s) => s.id)).not.toContain('sample-rent');
  });
  it('recentlyVerified sorts newest first and caps the count', () => {
    const r = recentlyVerified(all, 1);
    expect(r).toHaveLength(1);
    const dates = recentlyVerified(all, 10).map((s) => s.lastVerified);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
  it('byCategory filters by category key', () => {
    expect(byCategory(all, 'housing').map((s) => s.id)).toEqual(['sample-rent']);
  });
  it('byCounty returns only items listing that county', () => {
    expect(byCounty(all, '臺北市').map((s) => s.id)).toEqual(['sample-rent']);
    expect(byCounty(all, '高雄市')).toEqual([]);
  });
});
```

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/nav.test.ts tests/scenarios.test.ts tests/browse.test.ts` → FAIL.

- [ ] **Step 3: Implement**

`src/lib/nav.ts`:
```ts
import { CATEGORY_LABELS } from './labels';
import { COUNTIES, type County } from './schema';

export const COUNTY_SLUGS: Record<County, string> = {
  臺北市: 'taipei', 新北市: 'new-taipei', 桃園市: 'taoyuan', 臺中市: 'taichung', 臺南市: 'tainan',
  高雄市: 'kaohsiung', 基隆市: 'keelung', 新竹市: 'hsinchu-city', 新竹縣: 'hsinchu-county',
  嘉義市: 'chiayi-city', 嘉義縣: 'chiayi-county', 苗栗縣: 'miaoli', 彰化縣: 'changhua',
  南投縣: 'nantou', 雲林縣: 'yunlin', 屏東縣: 'pingtung', 宜蘭縣: 'yilan', 花蓮縣: 'hualien',
  臺東縣: 'taitung', 澎湖縣: 'penghu', 金門縣: 'kinmen', 連江縣: 'lienchiang',
};

export const MAIN_CITIES: County[] = ['臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市'];

export function countyFromSlug(slug: string): County | null {
  return COUNTIES.find((c) => COUNTY_SLUGS[c] === slug) ?? null;
}

export interface NavLink { label: string; href: string; desc?: string; external?: boolean; soon?: boolean }
export interface NavGroup { title: string; links: NavLink[] }
export interface NavItem { label: string; href: string; groups: NavGroup[]; soon?: boolean }

const SCENARIO_LINKS: NavLink[] = [
  { label: '育兒家庭', href: '/zh-tw/check/?scenario=family', desc: '生育、托育、育兒津貼' },
  { label: '長者', href: '/zh-tw/check/?scenario=senior', desc: '年滿 65 歲可看的補助' },
  { label: '租屋與購屋', href: '/zh-tw/check/?scenario=housing', desc: '租金補貼、貸款利息' },
  { label: '失業與就業', href: '/zh-tw/check/?scenario=employment', desc: '失業給付、求職補助' },
  { label: '身心障礙', href: '/zh-tw/check/?scenario=disability', desc: '生活補助、輔具、照顧' },
];

export const NAV: NavItem[] = [
  {
    label: '資格審查', href: '/zh-tw/check/',
    groups: [
      { title: '資格檢查', links: [{ label: '一般資格檢查', href: '/zh-tw/check/', desc: '回答幾個問題，看你可能符合哪些補助' }] },
      { title: '依情境', links: SCENARIO_LINKS },
    ],
  },
  {
    label: '補助查詢', href: '/zh-tw/subsidies/',
    groups: [
      {
        title: '依分類',
        links: Object.entries(CATEGORY_LABELS).map(([key, label]) => ({ label, href: `/zh-tw/category/${key}/` })),
      },
      {
        title: '依縣市',
        links: MAIN_CITIES.map((c) => ({ label: c, href: `/zh-tw/county/${COUNTY_SLUGS[c]}/` })).concat([
          { label: '其他縣市', href: '/zh-tw/subsidies/#counties' },
        ]),
      },
      {
        title: '精選',
        links: [
          { label: '即將截止', href: '/zh-tw/#closing', desc: '30 天內截止' },
          { label: '最近新增', href: '/zh-tw/#recent', desc: '最近核對的補助' },
        ],
      },
    ],
  },
  {
    label: '時事新聞', href: '/zh-tw/news/', soon: true,
    groups: [{
      title: '即將推出',
      links: [
        { label: '補助新規', href: '/zh-tw/news/', soon: true },
        { label: '法規修正', href: '/zh-tw/news/', soon: true },
        { label: '截止提醒', href: '/zh-tw/news/', soon: true },
      ],
    }],
  },
  {
    label: '娛樂消息', href: '/zh-tw/entertainment/', soon: true,
    groups: [{ title: '即將推出', links: [{ label: '敬請期待', href: '/zh-tw/entertainment/', soon: true }] }],
  },
  {
    label: '關於', href: '/about/',
    groups: [{
      title: '關於本站',
      links: [
        { label: '資料來源與方法', href: '/about/' },
        { label: '回報錯誤', href: 'https://github.com/tmwf1475/nowgist/issues', external: true },
        { label: '隱私權政策', href: '/privacy/' },
      ],
    }],
  },
];
```
Check `County` is exported from `src/lib/schema.ts` (it exports `COUNTIES`; if no `County` type exists, add `export type County = (typeof COUNTIES)[number];` there in this step). If `COUNTIES` spells a county differently from the keys above (for example `苗栗縣`), fix the key to match the array exactly; the first test (`covers every county`) and `tsc` catch any mismatch.

`src/lib/scenarios.ts`:
```ts
export interface Scenario { label: string; fields: Record<string, string>; note?: string }

export const SCENARIOS: Record<string, Scenario> = {
  family: { label: '育兒家庭', fields: { childCount: '1' } },
  senior: { label: '長者', fields: { age: '65' } },
  housing: { label: '租屋與購屋', fields: { isRenting: 'yes' } },
  employment: { label: '失業與就業', fields: { status: 'jobseeker' } },
  disability: {
    label: '身心障礙',
    fields: {},
    note: '身心障礙身分無法在這裡自動判斷，結果中的相關條件請手動確認。',
  },
  student: { label: '學生', fields: { status: 'student' } },
};

export function scenarioFields(key: string | null): { fields: Record<string, string>; note?: string } {
  if (key === null || !Object.hasOwn(SCENARIOS, key)) return { fields: {} };
  const s = SCENARIOS[key];
  return s.note ? { fields: { ...s.fields }, note: s.note } : { fields: { ...s.fields } };
}
```

`src/lib/browse.ts`:
```ts
import { daysBetween } from './dates';
import type { SubsidyView } from './load';

export function closingSoon(all: SubsidyView[], now: string, days = 30): SubsidyView[] {
  return all
    .filter((s) => !s.expired && s.deadline !== null && daysBetween(now, s.deadline) <= days)
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1));
}

export function recentlyVerified(all: SubsidyView[], n = 6): SubsidyView[] {
  return [...all]
    .filter((s) => !s.expired)
    .sort((a, b) => (a.lastVerified === b.lastVerified ? a.id.localeCompare(b.id) : a.lastVerified < b.lastVerified ? 1 : -1))
    .slice(0, n);
}

export function byCategory(all: SubsidyView[], key: string): SubsidyView[] {
  return all.filter((s) => s.category === key);
}

export function byCounty(all: SubsidyView[], county: string): SubsidyView[] {
  return all.filter((s) => (s.eligibility.counties ?? []).includes(county as never));
}
```

- [ ] **Step 4: Run to verify pass** — `npx vitest run && npm run typecheck` → PASS.

- [ ] **Step 5: Commit** — `git add src/lib tests && git commit -m "feat: add nav data, scenarios and browse helpers ..."` (with the Co-Authored-By trailer).

---

### Task 3: Search index endpoint, SearchBox and results page

**Files:**
- Create: `src/pages/zh-tw/search-index.json.ts`, `src/components/SearchBox.astro`, `src/pages/zh-tw/search.astro`

**Interfaces:**
- Consumes: `buildSearchIndex`, `search`, `SearchEntry` (Task 1); `loadSubsidies`.
- Produces: `/zh-tw/search-index.json` (array of `SearchEntry`, expired items included so the result page can mark them), `<SearchBox />` (no props), `/zh-tw/search/?q=`.

- [ ] **Step 1: Endpoint** — `src/pages/zh-tw/search-index.json.ts`

```ts
import type { APIRoute } from 'astro';
import { loadSubsidies } from '../../lib/load';
import { buildSearchIndex } from '../../lib/search';

export const GET: APIRoute = () =>
  new Response(JSON.stringify(buildSearchIndex(loadSubsidies())), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
```

- [ ] **Step 2: Component** — `src/components/SearchBox.astro`

```astro
---
interface Props { id?: string }
const { id = 'site-search' } = Astro.props;
---
<form class="search" role="search" action="/zh-tw/search/" method="get" data-search>
  <label class="sr-only" for={id}>搜尋補助</label>
  <input id={id} name="q" type="search" autocomplete="off" placeholder="搜尋補助，例如：生育、租金、長者" role="combobox" aria-expanded="false" aria-controls={`${id}-list`} aria-autocomplete="list" />
  <button type="submit">搜尋</button>
  <ul id={`${id}-list`} class="suggest" role="listbox" hidden></ul>
</form>

<script>
  import { search, type SearchEntry } from '../lib/search';

  let index: SearchEntry[] | null = null;
  async function load(): Promise<SearchEntry[]> {
    if (index) return index;
    try {
      const r = await fetch('/zh-tw/search-index.json');
      index = r.ok ? ((await r.json()) as SearchEntry[]) : [];
    } catch {
      index = [];
    }
    return index;
  }

  for (const form of document.querySelectorAll<HTMLFormElement>('form[data-search]')) {
    const input = form.querySelector('input') as HTMLInputElement;
    const list = form.querySelector('ul') as HTMLUListElement;
    let active = -1;

    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); active = -1; };
    const options = () => [...list.querySelectorAll<HTMLAnchorElement>('a')];
    const mark = () => options().forEach((a, i) => a.setAttribute('aria-selected', String(i === active)));

    async function render() {
      const q = input.value.trim();
      if (q === '') return close();
      const hits = search(await load(), q, 8);
      list.replaceChildren(
        ...hits.map((h) => {
          const li = document.createElement('li');
          li.setAttribute('role', 'option');
          const a = document.createElement('a');
          a.href = `/zh-tw/subsidies/${h.id}/`;
          a.textContent = h.counties.length > 0 ? `${h.name}（${h.counties.join('、')}）` : h.name;
          li.appendChild(a);
          return li;
        }),
      );
      list.hidden = hits.length === 0;
      input.setAttribute('aria-expanded', String(hits.length > 0));
      active = -1;
    }

    input.addEventListener('focus', () => { void load(); });
    input.addEventListener('input', () => { void render(); });
    input.addEventListener('keydown', (ev) => {
      const opts = options();
      if (ev.key === 'ArrowDown' && opts.length) { ev.preventDefault(); active = (active + 1) % opts.length; mark(); }
      else if (ev.key === 'ArrowUp' && opts.length) { ev.preventDefault(); active = (active - 1 + opts.length) % opts.length; mark(); }
      else if (ev.key === 'Enter' && active >= 0) { ev.preventDefault(); opts[active].click(); }
      else if (ev.key === 'Escape') close();
    });
    document.addEventListener('click', (ev) => { if (!form.contains(ev.target as Node)) close(); });
  }
</script>
```

- [ ] **Step 2b: Results page** — `src/pages/zh-tw/search.astro`

```astro
---
import Base from '../../layouts/Base.astro';
---
<Base title="搜尋補助 | NowGist" description="搜尋台灣政府補助與福利。" lang="zh-Hant-TW" noindex>
  <h1>搜尋結果</h1>
  <noscript><p class="notice">搜尋需要啟用 JavaScript；你輸入的內容不會被送出。你也可以改用<a href="/zh-tw/subsidies/">全部補助列表</a>。</p></noscript>
  <p id="search-summary" aria-live="polite"></p>
  <ul id="search-results"></ul>
  <p id="search-empty" hidden>找不到符合的補助。試試別的關鍵字，或使用<a href="/zh-tw/check/">資格檢查</a>、<a href="/zh-tw/subsidies/">全部補助列表</a>。</p>
</Base>

<script>
  import { search, type SearchEntry } from '../../lib/search';

  const q = new URLSearchParams(location.search).get('q')?.trim() ?? '';
  const summary = document.getElementById('search-summary')!;
  const list = document.getElementById('search-results')!;
  const empty = document.getElementById('search-empty')!;
  const input = document.querySelector<HTMLInputElement>('form[data-search] input');
  if (input) input.value = q;

  async function run() {
    if (q === '') { summary.textContent = '請在上方輸入關鍵字。'; return; }
    const r = await fetch('/zh-tw/search-index.json');
    const hits = search(r.ok ? ((await r.json()) as SearchEntry[]) : [], q);
    summary.textContent = `「${q}」共 ${hits.length} 筆`;
    empty.hidden = hits.length > 0;
    list.replaceChildren(
      ...hits.map((h) => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = `/zh-tw/subsidies/${h.id}/`;
        a.textContent = h.name;
        li.appendChild(a);
        li.appendChild(document.createTextNode(`｜${h.agency}｜${h.summary}`));
        return li;
      }),
    );
  }
  void run();
</script>
```

- [ ] **Step 3:** These depend on `Base` accepting `noindex` and showing the header search (Task 4). Do not build yet; commit after Task 4 passes the build.

---

### Task 4: Nav component and Base layout

**Files:**
- Create: `src/components/Nav.astro`
- Modify: `src/layouts/Base.astro`

**Interfaces:**
- Consumes: `NAV`, `NavLink` (Task 2); `SearchBox` (Task 3).
- Produces: `Base` gains optional prop `noindex?: boolean` (renders `<meta name="robots" content="noindex">`).

- [ ] **Step 1: Nav component** — `src/components/Nav.astro`

```astro
---
import { NAV } from '../lib/nav';
---
<button id="menu-btn" class="menu-btn" aria-expanded="false" aria-controls="main-nav">選單</button>
<nav id="main-nav" class="main-nav" aria-label="主選單">
  <ul class="menu">
    {NAV.map((item, i) => (
      <li class="menu-item" data-menu>
        <a class="top" href={item.href}>{item.label}{item.soon && <span class="soon">即將推出</span>}</a>
        <button class="menu-toggle" aria-expanded="false" aria-controls={`panel-${i}`} aria-label={`展開${item.label}選單`}>▾</button>
        <div class="panel" id={`panel-${i}`}>
          {item.groups.map((g) => (
            <div class="group">
              <h3>{g.title}</h3>
              <ul>
                {g.links.map((l) => (
                  <li>
                    <a
                      href={l.href}
                      class:list={{ soon: l.soon }}
                      {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    >
                      {l.label}{l.external && <span aria-hidden="true"> ↗</span>}{l.external && <span class="sr-only">（開新分頁）</span>}
                    </a>
                    {l.desc && <small>{l.desc}</small>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </li>
    ))}
  </ul>
</nav>

<script>
  const items = [...document.querySelectorAll<HTMLElement>('[data-menu]')];
  const btn = document.getElementById('menu-btn') as HTMLButtonElement;
  const nav = document.getElementById('main-nav') as HTMLElement;

  function setOpen(item: HTMLElement | null, open: boolean) {
    if (!item) return;
    item.classList.toggle('open', open);
    item.querySelector('.menu-toggle')?.setAttribute('aria-expanded', String(open));
  }
  const closeAll = () => items.forEach((i) => setOpen(i, false));

  for (const item of items) {
    item.querySelector('.menu-toggle')?.addEventListener('click', () => {
      const willOpen = !item.classList.contains('open');
      closeAll();
      setOpen(item, willOpen);
    });
  }
  btn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { closeAll(); nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('click', (ev) => {
    if (!(ev.target as HTMLElement).closest('[data-menu]')) closeAll();
  });
</script>
```

- [ ] **Step 2: Base layout** — edit `src/layouts/Base.astro`:
  - Frontmatter: add `noindex = false` to the destructured props and `noindex?: boolean;` to `Props`; add `import Nav from '../components/Nav.astro'; import SearchBox from '../components/SearchBox.astro';`.
  - In `<head>` add `{noindex && <meta name="robots" content="noindex" />}`.
  - Replace the whole `<header class="site-header">…</header>` with:

```astro
    <header class="site-header">
      <div class="header-top">
        <a class="brand" href="/">NowGist</a>
        <SearchBox />
      </div>
      <Nav />
    </header>
```

  - Replace the old `.site-header` CSS rules with the following (keep the other global rules). Menu panels open via CSS on hover and keyboard focus so the menu also works without JavaScript; the 0.15 s delay is the `transition-delay` on `visibility`:

```css
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .site-header { background: #1b4965; color: #fff; position: relative; }
  .site-header a { color: #fff; text-decoration: none; }
  .header-top { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; padding: 0.7rem 1rem; max-width: 70rem; margin: 0 auto; }
  .brand { font-weight: 700; font-size: 1.3rem; }
  .search { position: relative; flex: 1 1 18rem; display: flex; gap: 0.4rem; }
  .search input { flex: 1; padding: 0.5rem 0.7rem; border: 0; border-radius: 4px; font: inherit; }
  .search button { padding: 0.5rem 0.9rem; border: 0; border-radius: 4px; background: #e0a800; color: #1d2733; font: inherit; cursor: pointer; }
  .suggest { position: absolute; top: 100%; left: 0; right: 4rem; margin: 0.2rem 0 0; padding: 0; list-style: none; background: #fff; color: #1d2733; border: 1px solid #c7d0da; border-radius: 4px; z-index: 30; }
  .suggest[hidden] { display: none; }
  .suggest a { display: block; padding: 0.45rem 0.7rem; color: #1d2733; }
  .suggest a:hover, .suggest a[aria-selected='true'] { background: #e8f0f6; }
  .main-nav { background: #163a52; }
  .menu { display: flex; list-style: none; margin: 0 auto; padding: 0; max-width: 70rem; }
  .menu-item { position: relative; display: flex; align-items: center; }
  .menu-item > .top { padding: 0.7rem 0.9rem; display: inline-block; }
  .menu-toggle { background: none; border: 0; color: #fff; cursor: pointer; padding: 0.4rem 0.5rem 0.4rem 0; }
  .soon { margin-left: 0.4rem; font-size: 0.7rem; background: #55606e; border-radius: 3px; padding: 0 0.3rem; }
  a.soon { color: #aab4c0; }
  .panel { position: absolute; top: 100%; left: 0; z-index: 20; display: flex; gap: 2rem; min-width: 16rem; padding: 1rem 1.4rem; background: #fff; color: #1d2733; border: 1px solid #c7d0da; box-shadow: 0 6px 18px rgba(0,0,0,.15); visibility: hidden; opacity: 0; transition: opacity .1s, visibility 0s .15s; }
  .menu-item:hover > .panel, .menu-item:focus-within > .panel, .menu-item.open > .panel { visibility: visible; opacity: 1; }
  .panel a { color: #1b4965; }
  .panel h3 { margin: 0 0 .4rem; font-size: .85rem; color: #55606e; }
  .panel ul { list-style: none; margin: 0; padding: 0; }
  .panel li { margin-bottom: .45rem; }
  .panel small { display: block; color: #55606e; }
  .menu-btn { display: none; }
  @media (max-width: 767px) {
    .menu-btn { display: block; margin: 0 1rem .6rem; padding: .4rem .8rem; }
    .main-nav { display: none; }
    .main-nav.open { display: block; }
    .menu { flex-direction: column; }
    .menu-item { flex-wrap: wrap; }
    .menu-item > .top { flex: 1; }
    .panel { position: static; flex-direction: column; gap: .6rem; width: 100%; display: none; visibility: visible; opacity: 1; box-shadow: none; border: 0; }
    .menu-item:hover > .panel, .menu-item:focus-within > .panel { display: none; }
    .menu-item.open > .panel { display: flex; }
  }
```

- [ ] **Step 3: Build and check** — `npm run build && npm run smoke -- dist`. Expected: build succeeds; smoke may fail on links to pages from Task 5 not existing yet (`/zh-tw/category/…`, `/zh-tw/county/…`, `/zh-tw/news/`, `/zh-tw/subsidies/`) — that is expected until Task 5, so for now only confirm the build itself succeeds and `dist/zh-tw/search-index.json` exists and parses as a JSON array.

- [ ] **Step 4: Commit** Tasks 3 and 4 together: `git add src && git commit -m "feat: add mega-menu header and browser-side search ..."` (with trailer).

---

### Task 5: Listing and coming-soon pages

**Files:**
- Create: `src/components/SubsidyList.astro`, `src/components/ComingSoon.astro`, `src/pages/zh-tw/subsidies/index.astro`, `src/pages/zh-tw/category/[key].astro`, `src/pages/zh-tw/county/[slug].astro`, `src/pages/zh-tw/news.astro`, `src/pages/zh-tw/entertainment.astro`

**Interfaces:**
- Consumes: `byCategory`, `byCounty` (Task 2); `COUNTY_SLUGS`, `MAIN_CITIES`, `countyFromSlug` (Task 2); `CATEGORY_LABELS`; `COUNTIES`.
- Produces: `<SubsidyList items={SubsidyView[]} />`, `<ComingSoon title description />`.

- [ ] **Step 1: Components**

`src/components/SubsidyList.astro`:
```astro
---
import type { SubsidyView } from '../lib/load';
interface Props { items: SubsidyView[] }
const { items } = Astro.props;
---
{items.length === 0
  ? <p>目前沒有符合的補助資料。</p>
  : <ul>{items.map((s) => (
      <li>
        <a href={`/zh-tw/subsidies/${s.id}/`}>{s.name}</a>
        {s.expired && <span class="badge">已截止</span>}
        <small>｜{s.agency}｜{s.amount}</small>
      </li>
    ))}</ul>}
```

`src/components/ComingSoon.astro`:
```astro
---
import Base from '../layouts/Base.astro';
interface Props { title: string; description: string }
const { title, description } = Astro.props;
---
<Base title={`${title} | NowGist`} description={description} lang="zh-Hant-TW" noindex>
  <h1>{title}</h1>
  <p class="notice">{description}</p>
  <p>目前可以先使用：<a href="/zh-tw/check/">資格檢查</a>、<a href="/zh-tw/subsidies/">補助查詢</a>。</p>
</Base>
```

- [ ] **Step 2: Pages**

`src/pages/zh-tw/news.astro`:
```astro
---
import ComingSoon from '../../components/ComingSoon.astro';
---
<ComingSoon title="時事新聞" description="補助新規、法規修正與截止提醒將在內容審核流程準備好之後推出。為了避免提供未經查證的消息，這個區塊目前沒有內容。" />
```

`src/pages/zh-tw/entertainment.astro`:
```astro
---
import ComingSoon from '../../components/ComingSoon.astro';
---
<ComingSoon title="娛樂消息" description="這個區塊規劃中，目前沒有內容。" />
```

`src/pages/zh-tw/subsidies/index.astro`:
```astro
---
import Base from '../../../layouts/Base.astro';
import SubsidyList from '../../../components/SubsidyList.astro';
import { CATEGORY_LABELS } from '../../../lib/labels';
import { loadSubsidies } from '../../../lib/load';
import { COUNTY_SLUGS } from '../../../lib/nav';
import { COUNTIES } from '../../../lib/schema';
import { byCategory } from '../../../lib/browse';

const all = loadSubsidies();
---
<Base title="全部補助 | NowGist" description="依分類與縣市瀏覽所有補助。" lang="zh-Hant-TW">
  <h1>補助查詢</h1>
  <p>共 {all.length} 筆。也可以用上方搜尋框，或<a href="/zh-tw/check/">資格檢查</a>。</p>
  <h2 id="counties">依縣市</h2>
  <p>{COUNTIES.map((c) => <a href={`/zh-tw/county/${COUNTY_SLUGS[c]}/`}>{c}</a>).flatMap((a, i) => (i === 0 ? [a] : [' ｜ ', a]))}</p>
  {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
    <section>
      <h2><a href={`/zh-tw/category/${key}/`}>{label}</a></h2>
      <SubsidyList items={byCategory(all, key)} />
    </section>
  ))}
</Base>
```

`src/pages/zh-tw/category/[key].astro`:
```astro
---
import Base from '../../../layouts/Base.astro';
import SubsidyList from '../../../components/SubsidyList.astro';
import { CATEGORY_LABELS } from '../../../lib/labels';
import { loadSubsidies } from '../../../lib/load';
import { byCategory } from '../../../lib/browse';

export function getStaticPaths() {
  return Object.keys(CATEGORY_LABELS).map((key) => ({ params: { key } }));
}
const { key } = Astro.params;
const label = CATEGORY_LABELS[key as keyof typeof CATEGORY_LABELS];
const items = byCategory(loadSubsidies(), key as string);
---
<Base title={`${label} | NowGist`} description={`${label}相關的補助與福利。`} lang="zh-Hant-TW">
  <p><a href="/zh-tw/subsidies/">← 全部補助</a></p>
  <h1>{label}</h1>
  <SubsidyList items={items} />
</Base>
```

`src/pages/zh-tw/county/[slug].astro`:
```astro
---
import Base from '../../../layouts/Base.astro';
import SubsidyList from '../../../components/SubsidyList.astro';
import { loadSubsidies } from '../../../lib/load';
import { COUNTY_SLUGS, countyFromSlug } from '../../../lib/nav';
import { COUNTIES } from '../../../lib/schema';
import { byCounty } from '../../../lib/browse';

export function getStaticPaths() {
  return COUNTIES.map((c) => ({ params: { slug: COUNTY_SLUGS[c] } }));
}
const county = countyFromSlug(Astro.params.slug as string)!;
const items = byCounty(loadSubsidies(), county);
---
<Base title={`${county}補助 | NowGist`} description={`${county}的地方補助與福利。`} lang="zh-Hant-TW">
  <p><a href="/zh-tw/subsidies/">← 全部補助</a></p>
  <h1>{county}</h1>
  <p>這裡列出{county}專屬的補助；全國適用的補助請看<a href="/zh-tw/subsidies/">全部補助</a>。</p>
  <SubsidyList items={items} />
</Base>
```

- [ ] **Step 3: Build and smoke** — `npm run build && npm run smoke -- dist`. Expected: both pass now (all menu links resolve). If a menu link fails, fix the href in `src/lib/nav.ts` rather than adding a page.

- [ ] **Step 4: Commit** — `git add src && git commit -m "feat: add subsidy index, category, county and coming-soon pages ..."`.

---

### Task 6: Homepage and check-page scenario prefill

**Files:**
- Modify: `src/pages/zh-tw/index.astro` (full rewrite), `src/pages/zh-tw/check.astro`

**Interfaces:**
- Consumes: `closingSoon`, `recentlyVerified` (Task 2); `SCENARIOS` (Task 2); `MAIN_CITIES`, `COUNTY_SLUGS`; `SearchBox`.

- [ ] **Step 1: Rewrite the homepage** — `src/pages/zh-tw/index.astro`

```astro
---
import Base from '../../layouts/Base.astro';
import SearchBox from '../../components/SearchBox.astro';
import { closingSoon, recentlyVerified } from '../../lib/browse';
import { today } from '../../lib/dates';
import { loadSubsidies } from '../../lib/load';
import { COUNTY_SLUGS, MAIN_CITIES } from '../../lib/nav';
import { SCENARIOS } from '../../lib/scenarios';

const all = loadSubsidies();
const closing = closingSoon(all, today(), 30);
const recent = recentlyVerified(all, 6);
---
<Base
  title="台灣補助與福利查詢 | NowGist"
  description="整理台灣政府補助與福利的金額、資格與截止日，並提供資格檢查工具。"
  lang="zh-Hant-TW"
>
  <section class="hero">
    <h1>台灣補助與福利</h1>
    <p>整理官方公開資訊，附上原文依據與核對日期。</p>
    <SearchBox id="hero-search" />
    <p><a class="cta" href="/zh-tw/check/">資格檢查：我可能符合哪些補助？</a></p>
  </section>

  {all.length === 0 && <p>資料整理中，敬請期待。</p>}

  {closing.length > 0 && (
    <section id="closing">
      <h2>即將截止（30 天內）</h2>
      <ul class="cards">
        {closing.map((s) => (
          <li><a href={`/zh-tw/subsidies/${s.id}/`}>{s.name}</a><small>截止 {s.deadline}</small></li>
        ))}
      </ul>
    </section>
  )}

  <section>
    <h2>你的情況是？</h2>
    <ul class="cards">
      {Object.entries(SCENARIOS).map(([key, s]) => (
        <li><a href={`/zh-tw/check/?scenario=${key}`}>{s.label}</a></li>
      ))}
    </ul>
  </section>

  <section>
    <h2>依縣市看</h2>
    <ul class="cards">
      {MAIN_CITIES.map((c) => <li><a href={`/zh-tw/county/${COUNTY_SLUGS[c]}/`}>{c}</a></li>)}
      <li><a href="/zh-tw/subsidies/#counties">其他縣市</a></li>
    </ul>
  </section>

  {recent.length > 0 && (
    <section id="recent">
      <h2>最近新增</h2>
      <ul class="cards">
        {recent.map((s) => (
          <li><a href={`/zh-tw/subsidies/${s.id}/`}>{s.name}</a><small>核對日期 {s.lastVerified}</small></li>
        ))}
      </ul>
    </section>
  )}

  <p class="notice">每筆資料都來自官方原文並附核對日期；本站為民間整理，非政府網站，實際資格與金額以主管機關審核為準。</p>
</Base>

<style>
  .hero { padding: 1rem 0 0.5rem; }
  .hero :global(.search) { max-width: 36rem; }
  .hero :global(.search input) { border: 1px solid #c7d0da; }
  .cta { display: inline-block; margin-top: .8rem; padding: .6rem 1rem; background: #1b4965; color: #fff; border-radius: 4px; text-decoration: none; }
  .cards { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(12rem, 1fr)); gap: .6rem; }
  .cards li { border: 1px solid #dde3ea; border-radius: 6px; padding: .6rem .8rem; }
  .cards small { display: block; color: #55606e; }
</style>
```

Note: the hero `SearchBox` must have a different `id` from the header one (it does: `hero-search`). The hero input sits on a white background, so the override `border` above keeps it visible.

- [ ] **Step 2: Scenario prefill** — in `src/pages/zh-tw/check.astro`:
  - Add a note element above the form: `<p id="scenario-note" class="notice" hidden></p>`.
  - In the existing `<script>` block add `import { scenarioFields } from '../../lib/scenarios';` and, after the `form`/`out` constants, add:

```ts
  const scenario = scenarioFields(new URLSearchParams(location.search).get('scenario'));
  for (const [name, value] of Object.entries(scenario.fields)) {
    const field = form.elements.namedItem(name);
    if (field instanceof HTMLInputElement || field instanceof HTMLSelectElement) field.value = value;
  }
  if (scenario.note) {
    const note = document.getElementById('scenario-note')!;
    note.textContent = scenario.note;
    note.hidden = false;
  }
```

  Do not change anything else in the script.

- [ ] **Step 3: Verify** — `npm run build && npm run smoke -- dist && npm test`. Expected: all pass (the smoke link check treats `/zh-tw/check/?scenario=…` as `/zh-tw/check/`).

- [ ] **Step 4: Commit** — `git add src && git commit -m "feat: redesign homepage and add scenario prefill to the checker ..."`.

---

### Task 7: Smoke coverage for the new pages

**Files:**
- Modify: `src/lib/smoke.ts`, `scripts/smoke.ts`
- Test: `tests/smoke.test.ts` (add cases; do not change existing ones)

**Interfaces:**
- Produces: `missingExtraPages(distDir: string, paths: string[]): string[]`, `missingNoindex(distDir: string, files: string[]): string[]`.

- [ ] **Step 1: Write failing tests** — append to `tests/smoke.test.ts`:

```ts
import { missingExtraPages, missingNoindex } from '../src/lib/smoke';

describe('missingExtraPages', () => {
  it('reports absent pages only', () => {
    const dir = site({ 'zh-tw/news/index.html': '' });
    expect(missingExtraPages(dir, ['zh-tw/news/index.html', 'zh-tw/search/index.html'])).toEqual(['zh-tw/search/index.html']);
  });
});

describe('missingNoindex', () => {
  it('reports pages without a noindex robots tag', () => {
    const dir = site({
      'zh-tw/news/index.html': '<meta name="robots" content="noindex">',
      'zh-tw/entertainment/index.html': '<html></html>',
    });
    expect(missingNoindex(dir, ['zh-tw/news/index.html', 'zh-tw/entertainment/index.html'])).toEqual([
      'zh-tw/entertainment/index.html must carry <meta name="robots" content="noindex">',
    ]);
  });
});
```
(Put the `import` with the other imports at the top of the file.)

- [ ] **Step 2: Run to verify failure** — `npx vitest run tests/smoke.test.ts` → FAIL.

- [ ] **Step 3: Implement** — append to `src/lib/smoke.ts`:

```ts
export function missingExtraPages(distDir: string, paths: string[]): string[] {
  return paths.filter((p) => !existsSync(join(distDir, p)));
}

export function missingNoindex(distDir: string, files: string[]): string[] {
  const bad: string[] = [];
  for (const f of files) {
    const full = join(distDir, f);
    const html = existsSync(full) ? readFileSync(full, 'utf8') : '';
    if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html)) {
      bad.push(`${f} must carry <meta name="robots" content="noindex">`);
    }
  }
  return bad;
}
```

In `scripts/smoke.ts` add the imports (`missingExtraPages`, `missingNoindex`, `CATEGORY_LABELS` from `../src/lib/labels`, `COUNTIES` from `../src/lib/schema`, `COUNTY_SLUGS` from `../src/lib/nav`) and, after `missing` is computed:

```ts
const extra = [
  'zh-tw/search/index.html',
  'zh-tw/search-index.json',
  'zh-tw/subsidies/index.html',
  'zh-tw/news/index.html',
  'zh-tw/entertainment/index.html',
  ...Object.keys(CATEGORY_LABELS).map((k) => `zh-tw/category/${k}/index.html`),
  ...COUNTIES.map((c) => `zh-tw/county/${COUNTY_SLUGS[c]}/index.html`),
];
const missingExtra = missingExtraPages(distDir, extra);
const noindexBad = missingNoindex(distDir, ['zh-tw/news/index.html', 'zh-tw/entertainment/index.html', 'zh-tw/search/index.html']);
for (const p of missingExtra) console.error(`✗ missing page: ${p}`);
for (const p of noindexBad) console.error(`✗ ${p}`);
```
and include `missingExtra.length > 0 || noindexBad.length > 0` in the existing failure condition.

- [ ] **Step 4: Verify** — `npx vitest run && npm run build && npm run smoke -- dist` → PASS.

- [ ] **Step 5: Commit** — `git add src scripts tests && git commit -m "test: smoke-check new pages and noindex ..."`.

---

### Task 8: Browser verification and PR

**Files:** none (verification; fix any defect in the file that causes it, then re-run).

- [ ] **Step 1: Full checks** — `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist` → all pass.

- [ ] **Step 2: Manual browser check.** Serve `dist` (`npx astro preview --port 4325`) and use the headless Chromium already set up at `/tmp/claude-1000/s/683543053449/scratchpad/pw` (`LD_LIBRARY_PATH=/tmp/claude-1000/s/683543053449/scratchpad/libs/root/usr/lib/x86_64-linux-gnu`, Playwright core with `executablePath` as in `all.mjs`). Check at 1280 px and 390 px widths:
  - Hovering 「補助查詢」 shows the panel after about 0.15 s; clicking the ▾ toggle opens/closes it; Escape closes; Tab to the toggle opens the panel.
  - At 390 px the menu button opens the list and each item expands.
  - Typing 「生育」 in the header box shows suggestions; typing 「生小孩」 shows birth-related items; Enter with no selection lands on `/zh-tw/search/?q=…` and lists results; an unmatched query shows the empty message.
  - `/zh-tw/check/?scenario=senior` fills age 65; `?scenario=disability` shows the note; `?scenario=constructor` changes nothing.
  - Take screenshots of the homepage at both widths and read them to check the layout looks right.
  Record any defect, fix it, and repeat Step 1.

- [ ] **Step 3: Push and open the PR** (this is outward-facing — confirm with the user before pushing if they have not already said to). `git push -u origin design/2026-12-10-homepage-nav && gh pr create` with a title like "Homepage, mega-menu navigation and search", a body summarising the spec and test results, ending with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. Do NOT merge; report the PR number and stop.

---

## Self-Review

- **Spec coverage:** header and menu → Tasks 2, 4; new-tab rule → Task 4 (`external` links only); search index, matching, suggestions, results page → Tasks 1, 3; homepage sections 1–6 → Task 6; new pages (search, category, county, news, entertainment, search-index.json) → Tasks 3, 5; `?scenario=` prefill → Tasks 2, 6; noindex on coming-soon pages → Tasks 4, 5, 7; testing section → Tasks 1, 2, 7, 8. Spec item "資格審查 → 一般資格檢查 plus 5 shortcuts" is in `NAV`; the sixth scenario (學生) is homepage-only, as agreed.
- **Placeholders:** none; every code step has full code.
- **Type consistency:** `SearchEntry` fields match between `search.ts`, the endpoint and the tests; `scenarioFields` returns `{fields, note?}` everywhere; `COUNTY_SLUGS`/`countyFromSlug` names are the same in `nav.ts`, the county page and `scripts/smoke.ts`; `Base`'s `noindex` prop is used by `search.astro` and `ComingSoon.astro`.
- **Known to verify during implementation:** the `County` type export and county spellings in `schema.ts` (Task 2 note); that Astro serves `search-index.json.ts` under `trailingSlash: 'always'` as a file (Task 4 step 3 checks `dist/zh-tw/search-index.json`).
