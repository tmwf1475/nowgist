# Visual System and New Homepage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace ad-hoc colours with design tokens that provably meet WCAG AA, and rebuild the `/zh-tw/` homepage as an ordered list of section components with room for a future travel-guides section.

**Architecture:** `src/styles/tokens.css` holds CSS custom properties; `src/lib/contrast.ts` parses declared token pairs and computes ratios; a vitest test fails below 4.5:1 (3:1 for large/UI pairs). `src/lib/home-sections.ts` returns the ordered section list from data (counts computed, sections omitted when empty). `src/pages/zh-tw/index.astro` renders it with components in `src/components/home/`.

**Tech Stack:** Astro 7, TypeScript, vitest, plain CSS. No external fonts, images or scripts.

**Spec:** `docs/superpowers/specs/2026-12-11-site-redesign-design.md`

## Global Constraints

- Zero external requests; CSS-only decoration and inline SVG.
- Counts shown on the homepage are computed from data (`loadSubsidies`, `loadPlans`, `COUNTIES`), never hand-typed.
- Optional pages (plans) are linked only when they exist (CI fixture build has only `sample-birth`).
- Existing URLs do not change. Nav and homepage never link to a section without real content; travel guides render nothing until registered.
- Text/background pairs: normal text >= 4.5:1, large text (>= 24px, or >= 18.66px bold) and UI borders >= 3:1.
- Author/trailer/PR rules as in the spec.

---

### Task 1: Contrast audit of the current site

**Files:**
- Create: `/tmp/claude-1000/s/683543053449/scratchpad/work/contrast-audit.md` (scratch, not committed)

**Interfaces:** none (produces a list used by Task 2's token choices).

- [ ] **Step 1:** Run `npm run build`, serve with `astro preview --port 4399`, and with the headless Chromium in `scratchpad/pw/` (see `tools.mjs` for launch flags and `LD_LIBRARY_PATH`) load `/zh-tw/`, `/zh-tw/tools/`, `/zh-tw/plan/birth/`, and a subsidy page. For every visible text node compute `getComputedStyle` colour and the nearest non-transparent background colour; compute the WCAG ratio; write every pair below 4.5:1 to the scratch file with selector and ratio.
- [ ] **Step 2:** Read the list; it informs Task 2 (no commit).

### Task 2: Design tokens and contrast checker (TDD)

**Files:**
- Create: `src/lib/contrast.ts`, `tests/contrast.test.ts`, `src/styles/tokens.css`

**Interfaces:**
- Produces: `contrastRatio(fg: string, bg: string): number` (hex `#rgb`/`#rrggbb`), `parseTokenPairs(css: string): { name: string; fg: string; bg: string; min: number }[]` reading `/* pair: <name> <fgVar> <bgVar> <min> */` comments and resolving `--var: #hex;` declarations.
- Consumes: nothing.

- [ ] **Step 1: Failing test**

```ts
// tests/contrast.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contrastRatio, parseTokenPairs } from '../src/lib/contrast';

describe('contrastRatio', () => {
  it('black on white is 21', () => expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 1));
  it('same colour is 1', () => expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5));
  it('accepts 3-digit hex', () => expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 1));
  it('is symmetric', () => expect(contrastRatio('#1b4965', '#ffffff')).toBeCloseTo(contrastRatio('#ffffff', '#1b4965'), 8));
});

describe('token pairs', () => {
  const css = readFileSync('src/styles/tokens.css', 'utf8');
  const pairs = parseTokenPairs(css);
  it('declares at least one pair', () => expect(pairs.length).toBeGreaterThan(5));
  for (const p of pairs) {
    it(`${p.name} meets ${p.min}:1`, () => expect(contrastRatio(p.fg, p.bg)).toBeGreaterThanOrEqual(p.min));
  }
});
```

- [ ] **Step 2:** Run `npx vitest run tests/contrast.test.ts` — FAIL (module missing).
- [ ] **Step 3: Implement** `src/lib/contrast.ts`

```ts
function expand(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`bad colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(hex: string): number {
  const [r, g, b] = expand(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}
export function parseTokenPairs(css: string): { name: string; fg: string; bg: string; min: number }[] {
  const vars = new Map<string, string>();
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g)) vars.set(m[1]!, m[2]!);
  const out: { name: string; fg: string; bg: string; min: number }[] = [];
  for (const m of css.matchAll(/\/\*\s*pair:\s*(\S+)\s+(--[\w-]+)\s+(--[\w-]+)\s+([\d.]+)\s*\*\//g)) {
    const fg = vars.get(m[2]!);
    const bg = vars.get(m[3]!);
    if (!fg || !bg) throw new Error(`pair ${m[1]} uses an undeclared variable`);
    out.push({ name: m[1]!, fg, bg, min: Number(m[4]) });
  }
  return out;
}
```

- [ ] **Step 4:** Create `src/styles/tokens.css` with the palette. Required variables and pair comments (colours must be chosen so every pair passes; adjust hex values until the test passes — the test is the authority):

```css
:root {
  --ink: #14202b;          /* body text */
  --ink-soft: #3d4a57;     /* secondary text */
  --paper: #ffffff;
  --paper-alt: #f1f5f9;    /* alternating section background */
  --brand: #12384f;        /* header, primary buttons */
  --brand-deep: #0a2536;   /* nav bar, hero gradient end */
  --on-brand: #ffffff;
  --accent: #f2b705;       /* highlights, search button */
  --on-accent: #14202b;
  --link: #0b4f7c;
  --warn-bg: #fff3cd;
  --on-warn: #4a3500;
  --danger: #a4001c;
  --on-danger: #ffffff;
  --border: #7b8794;       /* UI borders, >= 3:1 on paper */
}
/* pair: body --ink --paper 4.5 */
/* pair: secondary --ink-soft --paper 4.5 */
/* pair: secondary-alt --ink-soft --paper-alt 4.5 */
/* pair: body-alt --ink --paper-alt 4.5 */
/* pair: on-brand --on-brand --brand 4.5 */
/* pair: on-brand-deep --on-brand --brand-deep 4.5 */
/* pair: accent-button --on-accent --accent 4.5 */
/* pair: link --link --paper 4.5 */
/* pair: link-alt --link --paper-alt 4.5 */
/* pair: warning --on-warn --warn-bg 4.5 */
/* pair: danger --on-danger --danger 4.5 */
/* pair: border --border --paper 3 */
/* pair: nav-vs-header --on-brand --brand-deep 4.5 */
```

Also add a distinguishability pair so header and nav bar are visibly different: `/* pair: header-vs-nav --brand --brand-deep 1.3 */` (a minimum separation, not a text pair).

- [ ] **Step 5:** Run the test until PASS (tune hex values only; never lower the `min`).
- [ ] **Step 6:** Commit `feat: design tokens with contrast tests`.

### Task 3: Apply tokens to the base layout and nav

**Files:**
- Modify: `src/layouts/Base.astro` (the global `<style is:global>` block and an `import '../styles/tokens.css'` in frontmatter), `src/components/Nav.astro`, `src/components/SearchBox.astro` (replace literal colours with `var(--…)`).

- [ ] **Step 1:** Replace every literal colour in those three files with a token (`#1b4965`→`var(--brand)`, `#163a52`→`var(--brand-deep)`, `#55606e`→`var(--ink-soft)`, `#1d2733`→`var(--ink)`, `#c7d0da`/`#dde3ea`→`var(--border)` for borders, `#fff6e0`→`var(--warn-bg)` with text `var(--on-warn)`, `#b00020`→`var(--danger)`, `#e0a800`→`var(--accent)` with `var(--on-accent)` text). Make the nav bar `--brand-deep` and the header `--brand` so they are visibly distinct; add a 3px `--accent` bottom border under the header.
- [ ] **Step 2:** Add focus styles: `:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }` and give links a visible underline (`text-decoration: underline; text-underline-offset: 3px`) in body copy.
- [ ] **Step 3:** Increase base font size to 17px and line-height 1.75; `main` max-width 60rem for the homepage via a `wide` prop on Base (default stays 46rem so reading pages do not change).
- [ ] **Step 4:** `npm run build && npm run smoke -- dist` PASS; rerun the Task 1 audit script and confirm zero pairs below 4.5:1 on the four sampled pages.
- [ ] **Step 5:** Commit `style: apply design tokens to layout, nav and search`.

### Task 4: Homepage section registry (TDD)

**Files:**
- Create: `src/lib/home-sections.ts`, `tests/home-sections.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type HomeSectionId = 'hero' | 'stats' | 'closing' | 'planners' | 'toolbox' | 'scenarios' | 'counties' | 'recent' | 'how';
  export interface HomeStats { subsidies: number; counties: number; plans: number; tools: number }
  export interface HomeInput { subsidyCount: number; closingCount: number; recentCount: number; planIds: string[]; toolCount: number }
  export function homeSections(i: HomeInput): HomeSectionId[]
  export function homeStats(i: { subsidyCount: number; planIds: string[]; toolCount: number }): HomeStats
  ```
  `homeSections` always returns `hero`, `stats`, `scenarios`, `counties`, `how`; adds `closing` only when `closingCount > 0`; `planners` only when `planIds` contains at least one id present in `PLAN_LINKS`; `toolbox` always (tools exist); `recent` only when `recentCount > 0`. Order is fixed: hero, stats, closing, planners, toolbox, scenarios, counties, recent, how. `homeStats.counties` is `COUNTIES.length`; `plans` counts only ids in `PLAN_LINKS`.
- A comment in the file marks where a future `travel` id is inserted.

- [ ] **Step 1:** Write tests: always-present set; `closing` omitted at 0 and present at 3; `planners` omitted for `['sample-birth']`, present for `['birth']`; order preserved; `homeStats` counts (`planIds: ['birth','laid-off','x']` → plans 2; counties 22).
- [ ] **Step 2:** Run, see FAIL. **Step 3:** Implement. **Step 4:** PASS. **Step 5:** Commit `feat: homepage section registry`.

### Task 5: Homepage components and page

**Files:**
- Create: `src/components/home/Hero.astro`, `Stats.astro`, `DeadlineCards.astro`, `PlannerCards.astro`, `ToolCards.astro`, `HowWeWork.astro`, `src/components/home/home.css`
- Modify: `src/pages/zh-tw/index.astro` (becomes the composer), `src/lib/nav.ts` (export `TOOL_LINKS` flat list from the tools group for `ToolCards`)

**Interfaces:**
- Consumes: `homeSections`, `homeStats` (Task 4), `closingSoon`, `recentlyVerified`, `SCENARIOS`, `MAIN_CITIES`, `COUNTY_SLUGS`, `PLAN_LINKS`, `loadPlans`.
- Produces: components with no required props except data arrays; each renders one `<section>` with a unique `id` and an `<h2>`.

- [ ] **Step 1: Hero.** Gradient from `--brand` to `--brand-deep`, use only the existing factual copy (no new claims): H1 `台灣補助與福利`, subtitle `整理官方公開資訊，附上原文依據與核對日期。`. Search box (existing `SearchBox`), then three large entry cards: 找補助 → `/zh-tw/check/`, 規劃時間軸 → first existing plan link (omit card when no plan exists), 試算 → `/zh-tw/tools/`. Inline SVG icons (no external files). Decorative shapes via CSS only.
- [ ] **Step 2: Stats.** Four numbers from `homeStats`, labels 筆補助 / 個縣市 / 個情境規劃 / 個試算工具. Plans stat hidden when 0 (fixture build).
- [ ] **Step 3: DeadlineCards** with days remaining computed using `daysBetween` from `src/lib/dates.ts` (reuse existing helper; add none). Badge text `剩 N 天`; urgent (<= 7 days) uses `--danger` background with `--on-danger` text.
- [ ] **Step 4: PlannerCards, ToolCards** from `PLAN_LINKS` filtered by existing plans, and `TOOL_LINKS`.
- [ ] **Step 5: HowWeWork** repeats only existing statements: every figure links to the official source with check date; drafts prepared with AI assistance and reviewed by a person; link to `/about/`.
- [ ] **Step 6: Alternate section backgrounds** (`--paper` / `--paper-alt`), card hover lift (`transform` + `box-shadow`, disabled under `prefers-reduced-motion`).
- [ ] **Step 7: Compose** `index.astro`: compute `HomeInput`, map section ids to components in registry order. Keep the `closing` anchor id and the 30-day logic. Keep the existing `<p class="notice">` disclaimer at the bottom.
- [ ] **Step 8:** `npm run build`; run `npm run smoke -- dist`; fixture build and smoke. Both PASS (no broken links with only `sample-birth`).
- [ ] **Step 9:** Browser check (Chromium): screenshot `/zh-tw/` at 1280px and 390px width to the scratchpad and read both images to confirm layout, no overflow (`document.documentElement.scrollWidth <= innerWidth`), zero external requests. Rerun the Task 1 audit; zero pairs below 4.5:1.
- [ ] **Step 10:** Commit `feat: new homepage with section registry and visual system`.

### Task 6: Root page and reserved-slot documentation

**Files:**
- Modify: `src/pages/index.astro`
- Create: `docs/home-sections.md`

- [ ] **Step 1:** `/` stays English with the same tokens, one card per section (currently one: 台灣補助與福利 → `/zh-tw/`, plus 工具與試算 → `/zh-tw/tools/`).
- [ ] **Step 2:** `docs/home-sections.md`: how to add a section (add id to `HomeSectionId`, add rule in `homeSections`, add component, add one case in `index.astro`), and the rule that a section with no real content must not be registered.
- [ ] **Step 3:** Full CI parity run (validate, tests, typecheck, build, smoke, fixture build/smoke) PASS.
- [ ] **Step 4:** Commit `docs: homepage section registry guide; style root page`.
