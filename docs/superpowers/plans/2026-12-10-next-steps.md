# Next Steps Implementation Plan (layoff planner, birth-subsidy comparison, time-sensitive subsidies, deploy, daily agent)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the next five items the user chose: time-sensitive subsidy data, a second scenario planner (被資遣了), a six-city birth-subsidy comparison page, Cloudflare deploy, and a safe daily drafting agent.

**Architecture:** Tasks 1-3 need no accounts and run now, one PR each, never merged without the user's instruction. Tasks 4-5 need user decisions or account actions and stop at a named hand-off. The layoff planner is data only (the plan engine and page already exist). The comparison page renders the existing free-text `amount`/`howToApply` of six subsidy files, so it adds no new numbers.

**Tech Stack:** Node 22 (`source ~/.nvm/nvm.sh && nvm use 22`), Astro 7, zod 4, vitest, `gh`. Research tooling in `/tmp/claude-1000/s/683543053449/scratchpad/work/` (see `2026-12-10-subsidy-crawl-roadmap.md`).

**Spec:** `docs/superpowers/specs/2026-12-09-subsidy-site-design.md`, `docs/superpowers/specs/2026-12-10-birth-planner-design.md`

## Global Constraints

- Never merge a PR without the user's explicit instruction in that turn.
- Never invent a number, date or eligibility rule. Unclear → `needs-review` / 「待確認」 / `timing: {kind:'none'}`.
- Every dated plan step and every key subsidy value needs `evidence.quote` copied verbatim from a fetched official page (whitespace-stripped containment is the check).
- No sample data in `data/`; fixtures go in `tests/fixtures/`.
- Never put user emails in commits or outward requests. Commit author is `115680765+tmwf1475@users.noreply.github.com`.
- Before any PR: `NOWGIST_TODAY=2026-12-10 npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist`.
- Commits end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
- Nav lists only sections with real content; 工具與試算 appears only at ≥5 working tools.

---

### Task 1: Time-sensitive subsidies first

**Files:**
- Create/Modify: `data/subsidies/*.json` (one file per subsidy actually read)

**Interfaces:**
- Consumes: `mk.mjs`, `fetchmany.sh`, `findlaw.sh`, `ship.sh` from the scratchpad work dir.
- Produces: new/updated subsidy files, one PR `draft/<date>-wave-time-sensitive`.

- [ ] **Step 1:** Fetch the official pages for 大型柴油車汰舊換新 (pcode O0020112 plus the 環境部 program page) and re-check 文化幣 (deadline 2026-12-31). Write `name url` lines to `lists/wave-ts.txt`, run `bash fetchmany.sh lists/wave-ts.txt`.
- [ ] **Step 2:** For each page with real content, write a spec JSON with amount, deadline, howToApply and evidence quotes; run `node mk.mjs specs/wave-ts.json`. Any quote that is not found is a hard error: fix the quote, never loosen the check. Pages that are empty or nav-only go to the skipped list.
- [ ] **Step 3:** Run the full verification line (Global Constraints). Expected: all pass.
- [ ] **Step 4:** `bash ship.sh "Add time-sensitive subsidies" "Time-sensitive subsidies (draft)" body.md`; confirm with the user before push.

### Task 2: Six-city birth-subsidy comparison page

**Files:**
- Create: `src/lib/compare.ts`, `src/pages/zh-tw/tools/birth-compare.astro`, `tests/compare.test.ts`
- Modify: `scripts/smoke.ts` (add the page to required extras)

**Interfaces:**
- Consumes: `loadSubsidies()` / `SubsidyView` from `src/lib/load.ts`; `MAIN_CITIES`, `COUNTY_SLUGS` from `src/lib/nav.ts`.
- Produces: `compareRows(all: SubsidyView[]): CompareRow[]` where `CompareRow = { city: County; id: string; name: string; amount: string; howToApply: string; sourceUrl: string; lastVerified: string }`.

- [ ] **Step 1: Write the failing test** (`tests/compare.test.ts`)

```ts
import { describe, it, expect } from 'vitest';
import { compareRows } from '../src/lib/compare';
import { makeSubsidy } from './helpers';

describe('compareRows', () => {
  it('returns one row per main city that has a birth subsidy, in MAIN_CITIES order', () => {
    const all = [
      makeSubsidy({ id: 'tainan-birth-subsidy', eligibility: { counties: ['臺南市'] } }),
      makeSubsidy({ id: 'taipei-birth-subsidy', eligibility: { counties: ['臺北市'] } }),
      makeSubsidy({ id: 'other', eligibility: { counties: ['臺北市'] } }),
    ];
    expect(compareRows(all).map((r) => r.city)).toEqual(['臺北市', '臺南市']);
  });
  it('skips expired subsidies', () => {
    const s = makeSubsidy({ id: 'taipei-birth-subsidy', eligibility: { counties: ['臺北市'] } });
    expect(compareRows([{ ...s, expired: true }])).toEqual([]);
  });
});
```

If `makeSubsidy` does not exist in `tests/helpers.ts`, read that file first and use its actual factory name and signature.

- [ ] **Step 2:** `npx vitest run tests/compare.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement** (`src/lib/compare.ts`)

```ts
import { MAIN_CITIES } from './nav';
import type { County } from './schema';
import type { SubsidyView } from './load';

export interface CompareRow {
  city: County; id: string; name: string; amount: string;
  howToApply: string; sourceUrl: string; lastVerified: string;
}

export function compareRows(all: SubsidyView[]): CompareRow[] {
  const rows: CompareRow[] = [];
  for (const city of MAIN_CITIES) {
    const s = all.find(
      (x) => !x.expired && x.id.endsWith('-birth-subsidy') && (x.eligibility.counties ?? []).includes(city),
    );
    if (s) rows.push({ city, id: s.id, name: s.name, amount: s.amount, howToApply: s.howToApply, sourceUrl: s.sourceUrl, lastVerified: s.lastVerified });
  }
  return rows;
}
```

- [ ] **Step 4:** Run the test → PASS.
- [ ] **Step 5:** Create the page `src/pages/zh-tw/tools/birth-compare.astro` (use `src/pages/zh-tw/plan/[id].astro` for the Base layout import and head pattern). It renders a table: 縣市, 金額 (verbatim `amount`), 申請方式 (verbatim `howToApply`), link to `/zh-tw/subsidies/<id>/`, 核對日期. Intro text states the amounts are the official wording and may differ by birth order and residency. No client script. Add `zh-tw/tools/birth-compare/index.html` to the extras list in `scripts/smoke.ts`.
- [ ] **Step 6:** Verification line; commit `Add six-city birth subsidy comparison`; PR `draft/2026-12-10-birth-compare`. Do not add it to the nav (needs ≥5 tools).

### Task 3: 「被資遣了」 scenario plan data

**Files:**
- Create: `data/plans/laid-off.json`
- Modify: `tests/scenarios.test.ts` only if it lists plan ids (read first)

**Interfaces:**
- Consumes: `planSchema` in `src/lib/plan-schema.ts`; subsidy ids `unemployment-benefit`, `early-reemployment-bonus`, `unemployed-nhi-premium-subsidy`, `midage-unemployed-employment-subsidies`, `mass-layoff-litigation-living-subsidy`.
- Produces: plan id `laid-off`; the page `/zh-tw/plan/laid-off/` is generated by the existing `[id].astro`.

The existing schema anchors are only `dueDate | birthDate`. A layoff plan needs a new anchor `separationDate` (離職日). Sub-steps:

- [ ] **Step 1: Failing test** in `tests/plan-schema.test.ts`: a plan with `anchors: ['separationDate']` and a step anchored `separationDate` parses; today it fails because `ANCHORS` lacks it.
- [ ] **Step 2:** Extend `ANCHORS` in `src/lib/plan-schema.ts`, the `Answers` type and `buildTimeline` in `src/lib/planner.ts` (treat `separationDate` like `birthDate`: a plain given date, no estimate), the questionnaire in `src/pages/zh-tw/plan/[id].astro` (label 「離職日」; the mode toggle shows only the anchors the plan lists), and the ruleText wording (「離職日後N天內」). Add a planner test for it. Run tests.
- [ ] **Step 3:** Research: from the subsidy files above and the official pages they cite (re-fetch; do not rely on memory), collect only periods the pages state (for example the 失業給付 application window after 離職, 提早就業獎助 timing). Quotes must appear verbatim on the fetched page; anything unclear gets `timing: {kind:'none'}`.
- [ ] **Step 4:** Write `data/plans/laid-off.json` (phases, steps with `subsidyId`, `notCovered`, `partnerNote` omitted). The `roles` and `insurance` appliesTo values must match what the questionnaire offers; read `plan-schema.ts` first. If `roles` is meaningless for this plan, omit it from every step.
- [ ] **Step 5:** Verification line; commit; PR `draft/2026-12-10-laid-off-plan`. Not added to the nav until the user approves.

### Task 4: Deploy to Cloudflare Pages (blocked on user)

**Hand-off needed from the user:** site name, domain, Cloudflare account access. Do not guess any of them.

- [ ] **Step 1:** Ask the user for the three items above. Stop here until answered.
- [ ] **Step 2:** Set `site` in `astro.config.mjs` to the chosen URL; add `public/robots.txt` and a sitemap if absent; verification line.
- [ ] **Step 3:** Add `.github/workflows/rebuild.yml`: cron daily plus `workflow_dispatch`, runs the build and calls the Cloudflare Pages deploy hook stored in a repo secret (the user creates the secret; never commit a token).
- [ ] **Step 4:** PR; the user connects the Pages project themselves.

### Task 5: Daily drafting agent (blocked on safety check)

- [ ] **Step 1:** Verify the GitHub token the agent would use cannot push to `main` and cannot merge: confirm branch protection on `main` (require PR + review) via `gh api repos/tmwf1475/nowgist/branches/main/protection`. If protection is absent, tell the user and stop; do not schedule.
- [ ] **Step 2:** Only after Step 1 passes and the user says go, create the schedule with the `schedule` skill; the prompt must restate every hard rule in `CLAUDE.md`.

## Order

Task 1 → Task 2 → Task 3, one PR each. Tasks 4 and 5 start only on the hand-offs named above.
