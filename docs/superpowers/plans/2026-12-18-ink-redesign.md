# Ink-landscape homepage redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Replace the top of the zh and en homepages and the shared header with the approved ink-landscape design (painting hero, carousel, big numbers, countdown, new-this-week, category columns, wax-seal logo) without breaking or removing any existing feature.

**Architecture:** New content lives in one typed config (`src/lib/home-content.ts`, zh and en). New Astro components render it (`HomeTop`, `HomeBands`, `Brand`). The existing homepage sections (travel, stats, closing, planners, tools, scenarios, counties, recent) stay below the new top, unchanged in markup, so their links, smoke checks and tests keep working. Header/nav keep the existing menu script and markup; only their look changes.

**Tech Stack:** Astro 7, TypeScript, vitest, plain CSS, small inline scripts. Fonts and images are self-hosted (no new third-party requests).

**Spec:** approved mockup (claude.ai artifact "NowGist 首頁設計稿", v16) and `docs/superpowers/specs/2026-12-09-subsidy-site-design.md`.

## Global Constraints

- Never merge the PR. Do not go live before the AdSense result: the home ad slot is hidden by default (`HOME_AD_ENABLED = false`).
- Never invent numbers or dates. Every number/date in `home-content.ts` comes from an existing guide in `data/guides` or from the official page cited next to it.
- No visible 已查核 / 待查證 / check-date text on the homepage or its cards. Source links stay.
- Each guide linked from the new homepage top appears once per page (no duplicates in the new top).
- Images: fixed width/height, WebP, `loading="lazy"` except the hero (`fetchpriority="high"`).
- Animation: only transform/opacity; parallax desktop-only; everything off under `prefers-reduced-motion`; no popups.
- Text contrast WCAG AA (>= 4.5:1); every new colour pair gets a `/* pair: */` line in `src/styles/tokens.css` (tested by `tests/contrast.test.ts`).
- Before the PR: `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist` all pass; LCP < 2.5 s and CLS measured and attached.
- Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; author tmwf1475.

## Existing features that must keep working (regression list)

1. Site search box with suggestions (header on every page) and `/search/`.
2. Header mega-menu: hover, focus, click-toggle, Escape, mobile burger accordion.
3. Language switch on every page (zh <-> en, falls back to the other home when no counterpart).
4. Homepage sections still present with the same ids: `#travel`, `#stats`, `#closing`/`#recent` (or their empty notes), `#planners`, `#toolbox`, `#scenarios`, `#counties`.
5. All internal links that exist on today's homepage still exist (checked by a before/after link diff in Task 1 and Task 8).
6. Article, subsidy, plan, tool, check, county, category, journey pages render as before (smoke + tests).
7. `<link rel=canonical>`, hreflang, sitemap, robots, ads.txt, AdSense script unchanged.

## File map

- Create `public/img/home/*.webp` (hero, hero-m, ridge, t-*.webp), `public/fonts/*.woff2` (subsets).
- Create `src/lib/home-content.ts` (content + types), `tests/home-content.test.ts`.
- Create `src/components/Brand.astro` (logo), `src/components/home/HomeTop.astro`, `src/components/home/HomeBands.astro`, `src/components/home/ink.css`, `src/components/home/ink.ts` (carousel/countdown/parallax script).
- Modify `src/layouts/Base.astro` (header look, fonts), `src/components/LangSwitch.astro` (pill), `src/components/views/Home.astro` (use new top, keep rest), `src/styles/tokens.css` (new tokens + pairs).
- Modify cards that show check dates on the homepage (`TravelCards.astro`, `GuideCards.astro` if used on home).

---

### Task 1: Baseline and safety net

**Files:** none changed (scratch output only).

- [ ] **Step 1:** `source ~/.nvm/nvm.sh && nvm use 22 && npm ci` (if node_modules is stale).
- [ ] **Step 2:** On the untouched branch run `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist`. Expected: all pass. If anything already fails, record it and tell the user before continuing.
- [ ] **Step 3:** Save the baseline: copy `dist/zh-tw/index.html` and `dist/en/index.html` to the scratchpad; extract the set of `href` values on each (cheerio script) as `before-zh.txt` / `before-en.txt`.

### Task 2: Self-hosted assets

**Files:** Create `public/img/home/*`, `public/fonts/*`.

- [ ] **Step 1:** Copy the approved images (hero.webp 1600x533, hero-m.webp 780x488, ridge.webp 1400x233, nine tinted card images) into `public/img/home/`.
- [ ] **Step 2:** Download font subsets (OFL) through the Google Fonts CSS `text=` parameter and save as woff2: Playball (`NowGist`), LXGW WenKai TC 700 (logo name + homepage headings), Zhi Mang Xing (`要`), Fraunces latin variable, Source Sans 3 latin 400/600/700.
- [ ] **Step 3:** Check total size added; note sizes in the PR.

### Task 3: Content config with a failing test first

**Files:** Create `src/lib/home-content.ts`, `tests/home-content.test.ts`.

**Produces:** `homeContent(locale): { slides, numbers, go, countdown, fresh, categories }`, `HOME_AD_ENABLED: boolean`.

- [ ] **Step 1:** Write tests: every linked slug exists in `guidesFor(locale)`; no slug appears twice across slides+numbers+go+countdown+fresh+categories; every source URL is https; expiry/date strings match `YYYY-MM-DD`; slides count 5 (zh) / 4 (en); en has no zh-passport-only items; `HOME_AD_ENABLED === false`.
- [ ] **Step 2:** Run, confirm fail. **Step 3:** Fill the config from the approved mockup (all numbers/dates are the ones re-checked against official pages earlier; the April holiday 4/3~4/6 is confirmed by `data/guides/holidays-2027.json`). **Step 4:** Run, confirm pass. **Step 5:** Commit.

### Task 4: Brand logo, header, language pill

**Files:** Create `Brand.astro`; modify `Base.astro`, `LangSwitch.astro`, `tokens.css`.

- [ ] **Step 1:** `Brand.astro`: inline SVG wax seal (gold 行書 要) + "NowGist" (Playball) + "要點手札" (楷體粗). Accessible name via `aria-label` on the link.
- [ ] **Step 2:** Restyle header to the paper look; keep every id/class the menu script and SearchBox use. Enlarge nav items (18px desktop, 16px phone). Language switch becomes a dark pill with globe icon, fixed at the right of the nav on phones.
- [ ] **Step 3:** Add token pairs and run `npm test` (contrast). **Step 4:** Browser check on a guide page, search page and a plan page: menu hover/keyboard/mobile accordion, search suggestions, language switch. **Step 5:** Commit.

### Task 5: Home top (hero, carousel, numbers, pre-departure list)

**Files:** Create `HomeTop.astro`, `ink.css`, `ink.ts`.

- [ ] **Step 1:** Markup: hero `<picture>` (hero-m under 860px, `fetchpriority="high"`, fixed size), all carousel slides stacked in one grid cell (first visible without JS), 4 numbers, 4-item pre-departure list.
- [ ] **Step 2:** Script: random start among first 3, drop expired slides, 6 s auto-advance, arrows, dots, swipe, pause on hover/focus, pause button, no autoplay under reduced motion, desktop-only parallax.
- [ ] **Step 3:** Verify without JS (first slide readable), with JS (advance, arrows, dots, pause), with reduced motion (no autoplay, no parallax). **Step 4:** Commit.

### Task 6: Bands (countdown, ad slot, new this week, categories)

**Files:** Create `HomeBands.astro`; extend `ink.css`.

- [ ] **Step 1:** Ridge dividers (decorative, `alt=""`, lazy), tinted band backgrounds with CSS noise, countdown computed in the browser (days left, expired hidden, section hidden if none left), fixed-height ad slot rendered only when `HOME_AD_ENABLED`, new-this-week cards with tinted images, four category columns with banners.
- [ ] **Step 2:** Decorations (lantern/feather) hidden on phones. **Step 3:** Commit.

### Task 7: Wire into the homepage, keep everything else

**Files:** Modify `Home.astro` (and `TravelCards.astro` check-date text).

- [ ] **Step 1:** In the `hero` case render `HomeTop` + `HomeBands`; leave every other case and `homeSections()` untouched (so `tests/home-sections.test.ts` still passes unchanged).
- [ ] **Step 2:** Remove visible check-date labels from homepage cards (`TravelCards` "查核 …"). Keep `dateModified` in article JSON-LD and the article page's own note.
- [ ] **Step 3:** `npm test && npm run typecheck && npm run build && npm run smoke -- dist`. **Step 4:** Commit.

### Task 8: Regression and performance proof

- [ ] **Step 1:** Link diff: every href in `before-*.txt` still present in the new `dist` homepages (print any missing; expected none).
- [ ] **Step 2:** Full commands from Global Constraints pass.
- [ ] **Step 3:** Run `astro preview`, take phone and desktop screenshots of zh and en home, one guide page, one subsidy page, search page; exercise the menu, search and language switch.
- [ ] **Step 4:** Measure LCP and CLS (phone slow-4G and desktop, 3 runs each) on the preview; both must be LCP < 2.5 s and CLS < 0.1.
- [ ] **Step 5:** Wording check: no 已查核 / 待查證 on the homepage HTML.

### Task 9: Open the PR (do not merge)

- [ ] **Step 1:** Push `draft/2026-12-18-ink-redesign`; open the PR with: what changed, what was deliberately kept, the numbers table (LCP/CLS), screenshots, font/image sizes, the licence notes, the open points (ad slot hidden until AdSense; 標楷體 replaced by an open kai font; 要點手札 trademark search), and the PR footer line.
- [ ] **Step 2:** Stop. Report to the user in plain Traditional Chinese. Merge only after the user says so.

## Self-review

- Spec coverage: carousel, numbers, pre-departure, countdown, ad slot, new, categories, bands, dividers, decor, parallax, logo, fonts, nav, language pill, en variant, no check dates, LCP/CLS, PR — each maps to Tasks 3-9.
- No placeholders; names used later (`homeContent`, `HOME_AD_ENABLED`, `HomeTop`, `HomeBands`, `Brand`) are defined in Tasks 3-6.
- Existing features: regression list is verified in Tasks 4, 7 and 8.
