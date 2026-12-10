# Birth Planner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the plan-data format and the browser-side "我要生小孩" timeline tool: a validated `data/plans/*.json` format, a pure date/timeline engine, an `.ics` export, and a static page per plan.

**Architecture:** Plans are JSON files in `data/plans/` validated by a zod schema (`src/lib/plan-schema.ts`) and cross-checked against `data/subsidies/`. A pure function `buildTimeline` (in `src/lib/planner.ts`) filters steps by the visitor's answers and resolves dates from an anchor date plus an offset. `src/lib/ics.ts` turns dated items into a calendar file. `src/pages/zh-tw/plan/[id].astro` renders one page per loaded plan with a questionnaire and a client-side timeline; nothing the visitor enters leaves the browser. With no plan files, no plan page is built.

**Tech Stack:** Astro 7 static site, TypeScript, zod 4, vitest. Node 22 via `source ~/.nvm/nvm.sh && nvm use 22`.

**Spec:** `docs/superpowers/specs/2026-12-10-birth-planner-design.md` (binding). Also `docs/superpowers/specs/2026-12-09-subsidy-site-design.md`.

## Global Constraints

- Static site. Everything the visitor types stays in the browser: no network request carries it, nothing is stored (no cookies, localStorage, URL query).
- NEVER invent or estimate a number, date, period or eligibility rule. A step has a computed date only if `timing.kind` is `"dated"` AND it carries `evidence` (verbatim quote + source URL). Otherwise `timing` is `{ "kind": "none" }` and the card says 「期限請洽主管機關」.
- NEVER put sample or test data in `data/`. Fixtures live in `tests/fixtures/`. This plan creates NO file under `data/`.
- No new runtime dependencies. Internal URLs ASCII. All client DOM is built with `createElement`/`textContent`, never `innerHTML`.
- Before the final commit of every task: `npm run validate && npm test && npm run typecheck` pass; the last task also runs `npm run build && npm run smoke -- dist`. Run with `NOWGIST_TODAY=2026-12-10`.
- Commit messages end with the trailer `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` (pass it as a second `-m`). Commit author must stay the repo's configured GitHub noreply identity; never put a personal email anywhere.
- Do not push, open a PR, or merge. Do not touch `data/`.
- The plan data itself (`data/plans/birth.json`) is NOT part of this plan: it needs research and verbatim quotes and ships as separate data PRs. Until then no plan page is built and the nav is unchanged.

## File Structure

- Modify `src/lib/dates.ts` — add `addDays`, `addMonths`.
- Modify `src/lib/schema.ts` — export `isoDate`.
- Create `src/lib/plan-schema.ts` — zod schema, enums, types.
- Modify `src/lib/labels.ts` — `ROLE_LABELS`, `INSURANCE_LABELS`.
- Create `src/lib/plans.ts` — `validatePlansDir`, `subsidyIdsIn`, `loadPlans`.
- Modify `scripts/validate-data.ts` — also validate plans.
- Create `src/lib/planner.ts` — `ruleText`, `stepApplies`, `buildTimeline`.
- Create `src/lib/ics.ts` — `escapeIcs`, `foldLine`, `buildIcs`.
- Create `src/pages/zh-tw/plan/[id].astro` — the page.
- Modify `src/lib/smoke.ts`, `scripts/smoke.ts` — plan pages checks.
- Modify `package.json` — `build:fixtures` also sets `PLANS_DIR`.
- Create `tests/fixtures/plans/sample-birth.json`; modify `tests/helpers.ts`; create `tests/dates-math.test.ts`, `tests/plan-schema.test.ts`, `tests/plans.test.ts`, `tests/planner.test.ts`, `tests/ics.test.ts`; modify `tests/smoke.test.ts`.

---

### Task 1: Date arithmetic helpers

**Files:**
- Modify: `src/lib/dates.ts`
- Test: `tests/dates-math.test.ts`

**Interfaces:**
- Produces: `addDays(date: string, n: number): string` and `addMonths(date: string, n: number): string` (dates are `YYYY-MM-DD`; UTC arithmetic; `addMonths` clamps the day to the target month's last day).

- [ ] **Step 1: Write the failing test** — create `tests/dates-math.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { addDays, addMonths } from '../src/lib/dates';

describe('addDays', () => {
  it('moves forward and backward across month ends', () => {
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
    expect(addDays('2027-06-15', -30)).toBe('2027-05-16');
    expect(addDays('2027-06-15', 60)).toBe('2027-08-14');
  });
  it('handles leap years', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
  });
});

describe('addMonths', () => {
  it('clamps to the last day of the target month', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2027-03-31', -1)).toBe('2027-02-28');
  });
  it('crosses year boundaries in both directions', () => {
    expect(addMonths('2027-11-15', 3)).toBe('2028-02-15');
    expect(addMonths('2027-01-15', -2)).toBe('2026-11-15');
    expect(addMonths('2027-12-31', 12)).toBe('2028-12-31');
  });
  it('returns the same date for 0', () => {
    expect(addMonths('2027-05-20', 0)).toBe('2027-05-20');
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/dates-math.test.ts`
Expected: FAIL (`addDays` is not exported / not a function).

- [ ] **Step 3: Implement** — append to `src/lib/dates.ts`:

```ts
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function addMonths(date: string, n: number): string {
  const [y, m, day] = date.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ny, nm, Math.min(day, last))).toISOString().slice(0, 10);
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/dates-math.test.ts && npm run typecheck`
Expected: PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/dates.ts tests/dates-math.test.ts
git commit -m "feat: add addDays and addMonths date helpers" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Plan schema, fixture and labels

**Files:**
- Modify: `src/lib/schema.ts` (export `isoDate`)
- Create: `src/lib/plan-schema.ts`
- Modify: `src/lib/labels.ts`
- Create: `tests/fixtures/plans/sample-birth.json`
- Modify: `tests/helpers.ts`
- Test: `tests/plan-schema.test.ts`

**Interfaces:**
- Produces from `plan-schema.ts`: consts `ROLES`, `INSURANCES`, `ANCHORS`, `UNITS`; types `Role`, `Insurance`, `Anchor`, `Plan`, `PlanStep`; `planSchema`, `stepSchema`.
- Produces from `labels.ts`: `ROLE_LABELS: Record<Role,string>`, `INSURANCE_LABELS: Record<Insurance,string>`.
- Produces from `tests/helpers.ts`: `makePlan(overrides?: Record<string, unknown>)` returning a fresh deep copy of the fixture plan JSON (plain object, not parsed).

- [ ] **Step 1: Create the fixture** — `tests/fixtures/plans/sample-birth.json` (all quotes are fake test text; this file is a fixture and must stay out of `data/`):

```json
{
  "id": "sample-birth",
  "name": "範例生育規劃（測試用）",
  "anchors": ["dueDate", "birthDate"],
  "phases": [
    { "id": "pregnancy", "label": "懷孕期" },
    { "id": "first-60-days", "label": "出生後前 60 天" },
    { "id": "first-year", "label": "出生後第一年" }
  ],
  "steps": [
    {
      "id": "prepare-leave",
      "title": "提出請假申請（測試）",
      "summary": "測試用：預產期前提出請假申請的範例步驟。",
      "phase": "pregnancy",
      "appliesTo": { "roles": ["mother"] },
      "timing": { "kind": "dated", "anchor": "dueDate", "offset": { "amount": 30, "unit": "days", "direction": "before" }, "bound": "deadline" },
      "evidence": { "quote": "測試用引文：預產期前三十日", "sourceUrl": "https://example.com/leave" },
      "lastVerified": "2026-12-01"
    },
    {
      "id": "register-birth",
      "title": "辦理出生登記（測試）",
      "summary": "測試用：向戶政事務所辦理新生兒出生登記的範例步驟。",
      "phase": "first-60-days",
      "timing": { "kind": "dated", "anchor": "birthDate", "offset": { "amount": 60, "unit": "days", "direction": "after" }, "bound": "deadline" },
      "evidence": { "quote": "測試用引文：出生後六十日內", "sourceUrl": "https://example.com/birth" },
      "lastVerified": "2026-12-01"
    },
    {
      "id": "father-leave",
      "title": "陪產假（測試）",
      "summary": "測試用：男性被保險人出生當日起可請的範例假別。",
      "phase": "first-60-days",
      "appliesTo": { "roles": ["father"] },
      "timing": { "kind": "dated", "anchor": "birthDate", "offset": { "amount": 0, "unit": "days", "direction": "after" }, "bound": "opens" },
      "evidence": { "quote": "測試用引文：分娩事實發生之日起", "sourceUrl": "https://example.com/father" },
      "lastVerified": "2026-12-01"
    },
    {
      "id": "maternity-grant",
      "title": "生育給付（測試）",
      "summary": "測試用：勞保被保險人申請生育給付的範例步驟。",
      "phase": "first-year",
      "subsidyId": "sample-rent",
      "appliesTo": { "insurance": ["labor"] },
      "timing": { "kind": "dated", "anchor": "birthDate", "offset": { "amount": 6, "unit": "months", "direction": "after" }, "bound": "deadline" },
      "evidence": { "quote": "測試用引文：出生之日起六個月內", "sourceUrl": "https://example.com/grant" },
      "lastVerified": "2026-12-01"
    },
    {
      "id": "county-grant",
      "title": "地方生育津貼（測試）",
      "summary": "測試用：臺北市設籍者的範例地方津貼，沒有明確期限。",
      "phase": "first-year",
      "appliesTo": { "counties": ["臺北市"] },
      "timing": { "kind": "none" },
      "lastVerified": "2026-12-01"
    }
  ]
}
```

- [ ] **Step 2: Add `makePlan`** — in `tests/helpers.ts` add at the top `import { readFileSync } from 'node:fs';` and at the end:

```ts
export function makePlan(overrides: Record<string, unknown> = {}) {
  const base = JSON.parse(readFileSync(new URL('./fixtures/plans/sample-birth.json', import.meta.url), 'utf8'));
  return { ...base, ...overrides };
}
```

- [ ] **Step 3: Write the failing test** — `tests/plan-schema.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { planSchema } from '../src/lib/plan-schema';
import { makePlan } from './helpers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const find = (p: any, id: string) => p.steps.find((s: any) => s.id === id);
const messages = (p: unknown) => {
  const r = planSchema.safeParse(p);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('planSchema', () => {
  it('accepts the fixture plan', () => {
    expect(messages(makePlan())).toEqual([]);
  });

  it('accepts an undated step that has no evidence', () => {
    const p = makePlan();
    expect(find(p, 'county-grant').evidence).toBeUndefined();
    expect(planSchema.safeParse(p).success).toBe(true);
  });

  it('rejects a dated step without evidence', () => {
    const p = makePlan();
    delete find(p, 'register-birth').evidence;
    expect(messages(p).join('\n')).toContain('steps.1.evidence');
  });

  it('rejects an evidence quote that is too short or a non-http source', () => {
    const p = makePlan();
    find(p, 'register-birth').evidence = { quote: 'ab', sourceUrl: 'ftp://x.test/a' };
    expect(messages(p).length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a step whose phase is not declared', () => {
    const p = makePlan();
    find(p, 'register-birth').phase = 'nope';
    expect(messages(p).join('\n')).toContain('steps.1.phase');
  });

  it('rejects duplicate step ids and duplicate phase ids', () => {
    const p = makePlan();
    p.steps[1].id = p.steps[0].id;
    p.phases[1].id = p.phases[0].id;
    const m = messages(p).join('\n');
    expect(m).toContain('steps.1.id');
    expect(m).toContain('phases.1.id');
  });

  it('rejects a dated step whose anchor is not listed in the plan anchors', () => {
    const p = makePlan({ anchors: ['dueDate'] });
    expect(messages(p).join('\n')).toContain('steps.1.timing.anchor');
  });

  it('rejects negative, fractional or oversized offsets and unknown units', () => {
    for (const bad of [-1, 1.5, 5000]) {
      const p = makePlan();
      find(p, 'register-birth').timing.offset.amount = bad;
      expect(planSchema.safeParse(p).success).toBe(false);
    }
    const p = makePlan();
    find(p, 'register-birth').timing.offset.unit = 'years';
    expect(planSchema.safeParse(p).success).toBe(false);
  });

  it('rejects non-slug ids and empty filter lists and a bad lastVerified', () => {
    expect(planSchema.safeParse(makePlan({ id: 'Bad Id' })).success).toBe(false);
    const p = makePlan();
    find(p, 'prepare-leave').appliesTo = { roles: [] };
    expect(planSchema.safeParse(p).success).toBe(false);
    const q = makePlan();
    find(q, 'prepare-leave').lastVerified = '2026-02-30';
    expect(planSchema.safeParse(q).success).toBe(false);
  });
});
```

- [ ] **Step 4: Run to verify it fails**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/plan-schema.test.ts`
Expected: FAIL (cannot resolve `../src/lib/plan-schema`).

- [ ] **Step 5: Implement** — in `src/lib/schema.ts` change `const isoDate = z` to `export const isoDate = z` (only that token). Create `src/lib/plan-schema.ts`:

```ts
import { z } from 'zod';
import { COUNTIES, INCOME_BANDS, isoDate } from './schema';

export const ROLES = ['mother', 'father'] as const;
export const INSURANCES = ['labor', 'civil', 'military', 'farmer', 'other'] as const;
export const ANCHORS = ['dueDate', 'birthDate'] as const;
export const UNITS = ['days', 'weeks', 'months'] as const;

export type Role = (typeof ROLES)[number];
export type Insurance = (typeof INSURANCES)[number];
export type Anchor = (typeof ANCHORS)[number];

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a lowercase slug');
const httpUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), 'must start with http:// or https://');

const timingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({
    kind: z.literal('dated'),
    anchor: z.enum(ANCHORS),
    offset: z.object({
      amount: z.number().int().min(0).max(1200),
      unit: z.enum(UNITS),
      direction: z.enum(['before', 'after']),
    }),
    bound: z.enum(['deadline', 'opens']),
  }),
]);

const nonEmpty = <T extends z.ZodType>(t: T) => z.array(t).min(1, 'a filter must list at least one value or be omitted').optional();

const appliesToSchema = z.object({
  roles: nonEmpty(z.enum(ROLES)),
  insurance: nonEmpty(z.enum(INSURANCES)),
  counties: nonEmpty(z.enum(COUNTIES)),
  incomeBands: nonEmpty(z.enum(INCOME_BANDS)),
});

export const stepSchema = z
  .object({
    id: slug,
    title: z.string().min(1),
    summary: z.string().min(10),
    phase: slug,
    subsidyId: slug.optional(),
    appliesTo: appliesToSchema.optional(),
    timing: timingSchema,
    evidence: z.object({ quote: z.string().min(4), sourceUrl: httpUrl }).optional(),
    lastVerified: isoDate,
  })
  .superRefine((s, ctx) => {
    if (s.timing.kind === 'dated' && !s.evidence) {
      ctx.addIssue({
        code: 'custom',
        path: ['evidence'],
        message: 'a dated step needs evidence (a verbatim quote and its source URL)',
      });
    }
  });

export const planSchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    anchors: z.array(z.enum(ANCHORS)).min(1),
    phases: z.array(z.object({ id: slug, label: z.string().min(1) })).min(1),
    steps: z.array(stepSchema).min(1),
  })
  .superRefine((p, ctx) => {
    const phaseIds = new Set<string>();
    p.phases.forEach((ph, i) => {
      if (phaseIds.has(ph.id)) ctx.addIssue({ code: 'custom', path: ['phases', i, 'id'], message: `duplicate phase id "${ph.id}"` });
      phaseIds.add(ph.id);
    });
    const stepIds = new Set<string>();
    p.steps.forEach((s, i) => {
      if (stepIds.has(s.id)) ctx.addIssue({ code: 'custom', path: ['steps', i, 'id'], message: `duplicate step id "${s.id}"` });
      stepIds.add(s.id);
      if (!phaseIds.has(s.phase)) ctx.addIssue({ code: 'custom', path: ['steps', i, 'phase'], message: `phase "${s.phase}" is not declared in phases` });
      if (s.timing.kind === 'dated' && !p.anchors.includes(s.timing.anchor)) {
        ctx.addIssue({ code: 'custom', path: ['steps', i, 'timing', 'anchor'], message: `anchor "${s.timing.anchor}" is not listed in the plan's anchors` });
      }
    });
  });

export type Plan = z.infer<typeof planSchema>;
export type PlanStep = z.infer<typeof stepSchema>;
```

In `src/lib/labels.ts`, change the first line to also import types from the plan schema and append labels:

```ts
import type { Insurance, Role } from './plan-schema';
```
(add as a new import line under the existing one) and at the end:

```ts
export const ROLE_LABELS: Record<Role, string> = {
  mother: '媽媽',
  father: '爸爸',
};

export const INSURANCE_LABELS: Record<Insurance, string> = {
  labor: '勞保',
  civil: '公保',
  military: '軍保',
  farmer: '農保',
  other: '其他或無投保',
};
```

- [ ] **Step 6: Run to verify it passes**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/plan-schema.test.ts && npm test && npm run typecheck`
Expected: all PASS, typecheck clean.

- [ ] **Step 7: Commit**

```bash
git add src/lib/schema.ts src/lib/plan-schema.ts src/lib/labels.ts tests/fixtures/plans tests/helpers.ts tests/plan-schema.test.ts
git commit -m "feat: add plan data schema, labels and fixture" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Plan loading and validation

**Files:**
- Create: `src/lib/plans.ts`
- Modify: `scripts/validate-data.ts`
- Test: `tests/plans.test.ts`

**Interfaces:**
- Consumes: `planSchema`, `Plan` (Task 2); `Failure` from `src/lib/validate.ts`.
- Produces:
  - `subsidyIdsIn(dir: string): string[]` — filenames in `dir` ending `.json`, without extension; `[]` when the dir is missing.
  - `validatePlansDir(dir: string, subsidyIds: string[]): Failure[]` — `[]` when `dir` is missing. Reports invalid JSON, schema issues, `id` not matching the filename, and `subsidyId`s not in `subsidyIds`.
  - `loadPlans(dir?: string, subsidyDir?: string): Plan[]` — defaults `process.env.PLANS_DIR ?? 'data/plans'` and `process.env.DATA_DIR ?? 'data/subsidies'`; `[]` when `dir` is missing; throws an Error listing all failures when invalid.

- [ ] **Step 1: Write the failing test** — `tests/plans.test.ts`:

```ts
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPlans, subsidyIdsIn, validatePlansDir } from '../src/lib/plans';
import { makePlan } from './helpers';

function dirWith(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-plans-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

describe('subsidyIdsIn', () => {
  it('lists json basenames and tolerates a missing dir', () => {
    expect(subsidyIdsIn('/nonexistent/nowgist')).toEqual([]);
    expect(subsidyIdsIn('tests/fixtures/site').sort()).toEqual(['sample-rent', 'sample-senior']);
  });
});

describe('validatePlansDir', () => {
  it('returns no failures for a missing directory', () => {
    expect(validatePlansDir('/nonexistent/nowgist', [])).toEqual([]);
  });

  it('passes the fixture plan when its subsidy exists', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    expect(validatePlansDir(dir, ['sample-rent'])).toEqual([]);
  });

  it('reports invalid JSON', () => {
    const [f] = validatePlansDir(dirWith({ 'broken.json': '{ nope' }), []);
    expect(f.file).toBe('broken.json');
    expect(f.errors[0]).toContain('invalid JSON');
  });

  it('reports schema errors with their path', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan({ steps: [] })) });
    const [f] = validatePlansDir(dir, ['sample-rent']);
    expect(f.errors.join('\n')).toContain('steps');
  });

  it('reports an id that does not match the filename', () => {
    const dir = dirWith({ 'other.json': JSON.stringify(makePlan()) });
    const [f] = validatePlansDir(dir, ['sample-rent']);
    expect(f.errors.join('\n')).toContain('must match filename');
  });

  it('reports a subsidyId that has no subsidy file', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    const [f] = validatePlansDir(dir, []);
    expect(f.errors.join('\n')).toContain('maternity-grant');
    expect(f.errors.join('\n')).toContain('sample-rent');
  });
});

describe('loadPlans', () => {
  it('returns [] for a missing directory', () => {
    expect(loadPlans('/nonexistent/nowgist', 'tests/fixtures/site')).toEqual([]);
  });

  it('loads the fixture plan', () => {
    const plans = loadPlans('tests/fixtures/plans', 'tests/fixtures/site');
    expect(plans.map((p) => p.id)).toEqual(['sample-birth']);
    expect(plans[0].steps).toHaveLength(5);
  });

  it('throws listing the failures when a plan is invalid', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    expect(() => loadPlans(dir, '/nonexistent/nowgist')).toThrow(/sample-birth\.json/);
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/plans.test.ts`
Expected: FAIL (cannot resolve `../src/lib/plans`).

- [ ] **Step 3: Implement** — `src/lib/plans.ts`:

```ts
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { planSchema, type Plan } from './plan-schema';
import type { Failure } from './validate';

export function subsidyIdsIn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length));
}

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

export function validatePlansDir(dir: string, subsidyIds: string[]): Failure[] {
  if (!existsSync(dir)) return [];
  const known = new Set(subsidyIds);
  const failures: Failure[] = [];
  for (const file of jsonFiles(dir)) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (e) {
      failures.push({ file, errors: [`invalid JSON: ${(e as Error).message}`] });
      continue;
    }
    const result = planSchema.safeParse(raw);
    if (!result.success) {
      failures.push({
        file,
        errors: result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
      });
      continue;
    }
    const errors: string[] = [];
    if (`${result.data.id}.json` !== file) errors.push(`id "${result.data.id}" must match filename`);
    for (const s of result.data.steps) {
      if (s.subsidyId && !known.has(s.subsidyId)) {
        errors.push(`step "${s.id}": subsidyId "${s.subsidyId}" has no file in the subsidies directory`);
      }
    }
    if (errors.length > 0) failures.push({ file, errors });
  }
  return failures;
}

export function loadPlans(
  dir: string = process.env.PLANS_DIR ?? 'data/plans',
  subsidyDir: string = process.env.DATA_DIR ?? 'data/subsidies',
): Plan[] {
  if (!existsSync(dir)) return [];
  const failures = validatePlansDir(dir, subsidyIdsIn(subsidyDir));
  if (failures.length > 0) {
    throw new Error(failures.map((f) => `${f.file}: ${f.errors.join('; ')}`).join('\n'));
  }
  return jsonFiles(dir).map((f) => planSchema.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
}
```

Replace `scripts/validate-data.ts` with:

```ts
import { subsidyIdsIn, validatePlansDir } from '../src/lib/plans';
import { validateDir } from '../src/lib/validate';

const dir = process.env.DATA_DIR ?? 'data/subsidies';
const plansDir = process.env.PLANS_DIR ?? 'data/plans';

const groups = [
  { label: dir, failures: validateDir(dir) },
  { label: plansDir, failures: validatePlansDir(plansDir, subsidyIdsIn(dir)) },
];

let bad = false;
for (const { label, failures } of groups) {
  if (failures.length === 0) {
    console.log(`✓ ${label}: all data files valid`);
    continue;
  }
  bad = true;
  for (const f of failures) {
    console.error(`✗ ${label}/${f.file}`);
    for (const e of f.errors) console.error(`    ${e}`);
  }
}
if (bad) process.exit(1);
```

- [ ] **Step 4: Run to verify it passes**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && export NOWGIST_TODAY=2026-12-10 && npx vitest run tests/plans.test.ts && npm run validate && PLANS_DIR=tests/fixtures/plans DATA_DIR=tests/fixtures/site npm run validate && npm test && npm run typecheck`
Expected: all PASS. The plain `npm run validate` prints two `✓` lines (`data/plans` is missing, which counts as valid). The fixtures run prints two `✓` lines.

- [ ] **Step 5: Commit**

```bash
git add src/lib/plans.ts scripts/validate-data.ts tests/plans.test.ts
git commit -m "feat: load and validate plan files with subsidy cross-checks" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Timeline engine

**Files:**
- Create: `src/lib/planner.ts`
- Test: `tests/planner.test.ts`

**Interfaces:**
- Consumes: `Plan`, `PlanStep`, `Role`, `Insurance` (Task 2); `addDays`, `addMonths`, `daysBetween` (Task 1 / existing `dates.ts`); `County`, `IncomeBand` from `schema.ts`.
- Produces (all exported from `src/lib/planner.ts`):
  - `type DatedTiming = Extract<PlanStep['timing'], { kind: 'dated' }>`
  - `interface Answers { role: Role; dueDate?: string; birthDate?: string; county?: County; insurance?: Insurance; incomeBand?: IncomeBand }`
  - `type StepStatus = 'overdue' | 'soon' | 'upcoming' | 'open' | 'undated'`
  - `interface TimelineItem { step: PlanStep; date: string | null; estimated: boolean; status: StepStatus; rule: string | null }`
  - `interface TimelinePhase { id: string; label: string; items: TimelineItem[] }`
  - `interface Timeline { phases: TimelinePhase[]; total: number; next: TimelineItem | null }`
  - `ruleText(t: DatedTiming): string`
  - `stepApplies(step: PlanStep, a: Answers): boolean`
  - `buildTimeline(plan: Plan, answers: Answers, today: string): Timeline`

Semantics (binding, from the spec):
- A missing answer for a filter matches every step. A step with no `appliesTo` always applies.
- Birth-date-anchored step: uses `birthDate` if given; else `dueDate` with `estimated: true`; else no date.
- Due-date-anchored step: dropped when `birthDate` is given; else uses `dueDate`; else no date.
- A dated step with no resolvable date is kept with `date: null`, status `undated`, and `rule` = its rule text. A `kind: 'none'` step has `rule: null`.
- Status for `bound: 'deadline'`: `diff = daysBetween(today, date)`; `diff < 0` → `overdue`; `diff <= 30` → `soon`; else `upcoming`. For `bound: 'opens'`: `diff <= 0` → `open`; else `upcoming`.
- Phases follow the plan's phase order, empty phases are omitted, items within a phase sort by date ascending with undated last (stable).
- `next` = the earliest-dated item whose status is `soon` or `upcoming`, else `null`. `total` = number of items.

- [ ] **Step 1: Write the failing test** — `tests/planner.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { planSchema, type Plan } from '../src/lib/plan-schema';
import { buildTimeline, ruleText, stepApplies, type Answers, type Timeline } from '../src/lib/planner';
import { makePlan } from './helpers';

const TODAY = '2027-03-01';
const plan: Plan = planSchema.parse(makePlan());
const items = (t: Timeline) => t.phases.flatMap((p) => p.items);
const get = (t: Timeline, id: string) => items(t).find((i) => i.step.id === id);

describe('ruleText', () => {
  const t = (anchor: 'dueDate' | 'birthDate', amount: number, unit: 'days' | 'weeks' | 'months', direction: 'before' | 'after', bound: 'deadline' | 'opens') =>
    ruleText({ kind: 'dated', anchor, offset: { amount, unit, direction }, bound });
  it('describes each combination in words', () => {
    expect(t('birthDate', 60, 'days', 'after', 'deadline')).toBe('出生日後60天內');
    expect(t('birthDate', 6, 'months', 'after', 'deadline')).toBe('出生日後6個月內');
    expect(t('birthDate', 0, 'days', 'after', 'opens')).toBe('出生日當日起');
    expect(t('birthDate', 2, 'weeks', 'after', 'opens')).toBe('出生日後2週起');
    expect(t('dueDate', 30, 'days', 'before', 'deadline')).toBe('預產期前30天須完成');
    expect(t('dueDate', 10, 'days', 'before', 'opens')).toBe('預產期前10天起可開始');
  });
});

describe('stepApplies', () => {
  const step = plan.steps.find((s) => s.id === 'maternity-grant')!;
  it('matches when the answer is missing or listed, not when it differs', () => {
    expect(stepApplies(step, { role: 'mother' })).toBe(true);
    expect(stepApplies(step, { role: 'mother', insurance: 'labor' })).toBe(true);
    expect(stepApplies(step, { role: 'mother', insurance: 'civil' })).toBe(false);
  });
  it('always applies a step without filters', () => {
    expect(stepApplies(plan.steps.find((s) => s.id === 'register-birth')!, { role: 'father' })).toBe(true);
  });
});

describe('buildTimeline: due-date mode, mother', () => {
  const a: Answers = { role: 'mother', dueDate: '2027-06-15' };
  const tl = buildTimeline(plan, a, TODAY);

  it('keeps the plan phase order and the applicable steps', () => {
    expect(tl.phases.map((p) => p.id)).toEqual(['pregnancy', 'first-60-days', 'first-year']);
    expect(tl.total).toBe(4);
    expect(items(tl).map((i) => i.step.id)).toEqual(['prepare-leave', 'register-birth', 'maternity-grant', 'county-grant']);
  });
  it('computes dates from the due date, marking birth-anchored ones as estimated', () => {
    expect(get(tl, 'prepare-leave')).toMatchObject({ date: '2027-05-16', estimated: false, status: 'upcoming', rule: '預產期前30天須完成' });
    expect(get(tl, 'register-birth')).toMatchObject({ date: '2027-08-14', estimated: true, status: 'upcoming' });
    expect(get(tl, 'maternity-grant')).toMatchObject({ date: '2027-12-15', estimated: true });
  });
  it('shows a step without timing as undated with no rule, sorted last in its phase', () => {
    expect(get(tl, 'county-grant')).toMatchObject({ date: null, status: 'undated', rule: null });
    expect(tl.phases[2].items.map((i) => i.step.id)).toEqual(['maternity-grant', 'county-grant']);
  });
  it('reports the nearest upcoming dated item', () => {
    expect(tl.next?.step.id).toBe('prepare-leave');
  });
});

describe('buildTimeline: roles', () => {
  it('shows father-only steps to fathers and hides mother-only ones', () => {
    const tl = buildTimeline(plan, { role: 'father', dueDate: '2027-06-15' }, TODAY);
    expect(items(tl).map((i) => i.step.id)).toEqual(['register-birth', 'father-leave', 'maternity-grant', 'county-grant']);
    expect(get(tl, 'father-leave')).toMatchObject({ date: '2027-06-15', status: 'upcoming', rule: '出生日當日起', estimated: true });
  });
});

describe('buildTimeline: birth-date mode', () => {
  it('drops due-date-anchored steps and does not mark dates as estimated', () => {
    const tl = buildTimeline(plan, { role: 'mother', birthDate: '2027-02-10' }, TODAY);
    expect(get(tl, 'prepare-leave')).toBeUndefined();
    expect(tl.total).toBe(3);
    expect(get(tl, 'register-birth')).toMatchObject({ date: '2027-04-11', estimated: false, status: 'upcoming' });
  });
  it('prefers the birth date when both dates are given', () => {
    const tl = buildTimeline(plan, { role: 'mother', birthDate: '2027-02-10', dueDate: '2027-06-15' }, TODAY);
    expect(get(tl, 'register-birth')?.date).toBe('2027-04-11');
  });
  it('marks a deadline within 30 days as soon and a past one as overdue', () => {
    expect(get(buildTimeline(plan, { role: 'mother', birthDate: '2027-01-15' }, TODAY), 'register-birth')).toMatchObject({ date: '2027-03-16', status: 'soon' });
    const late = buildTimeline(plan, { role: 'mother', birthDate: '2026-12-01' }, TODAY);
    expect(get(late, 'register-birth')).toMatchObject({ date: '2027-01-30', status: 'overdue' });
    expect(late.next?.step.id).toBe('maternity-grant');
  });
  it('marks an already-open "opens" step as open and it is not "next"', () => {
    const tl = buildTimeline(plan, { role: 'father', birthDate: '2027-01-01' }, TODAY);
    expect(get(tl, 'father-leave')).toMatchObject({ date: '2027-01-01', status: 'open' });
    expect(tl.next?.step.id).not.toBe('father-leave');
  });
});

describe('buildTimeline: the 30-day boundary', () => {
  it('treats exactly 30 days as soon and 31 days as upcoming', () => {
    expect(get(buildTimeline(plan, { role: 'mother', dueDate: '2027-04-30' }, TODAY), 'prepare-leave')).toMatchObject({ date: '2027-03-31', status: 'soon' });
    expect(get(buildTimeline(plan, { role: 'mother', dueDate: '2027-05-01' }, TODAY), 'prepare-leave')).toMatchObject({ date: '2027-04-01', status: 'upcoming' });
  });
});

describe('buildTimeline: filters', () => {
  it('filters by insurance and county, and keeps everything when unanswered', () => {
    const base: Answers = { role: 'mother', dueDate: '2027-06-15' };
    const ids = (a: Answers) => items(buildTimeline(plan, a, TODAY)).map((i) => i.step.id);
    expect(ids({ ...base, insurance: 'civil' })).not.toContain('maternity-grant');
    expect(ids({ ...base, insurance: 'labor' })).toContain('maternity-grant');
    expect(ids({ ...base, county: '新北市' })).not.toContain('county-grant');
    expect(ids({ ...base, county: '臺北市' })).toContain('county-grant');
    expect(ids(base)).toEqual(expect.arrayContaining(['maternity-grant', 'county-grant']));
  });
  it('filters by income band', () => {
    const p = planSchema.parse(makePlan());
    p.steps.find((s) => s.id === 'county-grant')!.appliesTo = { incomeBands: ['low'] };
    const has = (a: Answers) => items(buildTimeline(p, a, TODAY)).some((i) => i.step.id === 'county-grant');
    expect(has({ role: 'mother', incomeBand: 'general' })).toBe(false);
    expect(has({ role: 'mother', incomeBand: 'low' })).toBe(true);
    expect(has({ role: 'mother' })).toBe(true);
  });
});

describe('buildTimeline: no dates entered', () => {
  it('keeps every applicable step undated and has no next item', () => {
    const tl = buildTimeline(plan, { role: 'mother' }, TODAY);
    expect(tl.total).toBe(4);
    expect(items(tl).every((i) => i.date === null && i.status === 'undated')).toBe(true);
    expect(get(tl, 'register-birth')?.rule).toBe('出生日後60天內');
    expect(tl.next).toBeNull();
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/planner.test.ts`
Expected: FAIL (cannot resolve `../src/lib/planner`).

- [ ] **Step 3: Implement** — `src/lib/planner.ts`:

```ts
import { addDays, addMonths, daysBetween } from './dates';
import type { Insurance, Plan, PlanStep, Role } from './plan-schema';
import type { County, IncomeBand } from './schema';

export type DatedTiming = Extract<PlanStep['timing'], { kind: 'dated' }>;

export interface Answers {
  role: Role;
  dueDate?: string;
  birthDate?: string;
  county?: County;
  insurance?: Insurance;
  incomeBand?: IncomeBand;
}

export type StepStatus = 'overdue' | 'soon' | 'upcoming' | 'open' | 'undated';

export interface TimelineItem {
  step: PlanStep;
  date: string | null;
  estimated: boolean;
  status: StepStatus;
  rule: string | null;
}

export interface TimelinePhase { id: string; label: string; items: TimelineItem[] }
export interface Timeline { phases: TimelinePhase[]; total: number; next: TimelineItem | null }

const ANCHOR_LABELS = { dueDate: '預產期', birthDate: '出生日' } as const;
const UNIT_LABELS = { days: '天', weeks: '週', months: '個月' } as const;
const SOON_DAYS = 30;

export function ruleText(t: DatedTiming): string {
  const label = ANCHOR_LABELS[t.anchor];
  const { amount, unit, direction } = t.offset;
  const span = `${amount}${UNIT_LABELS[unit]}`;
  if (direction === 'before') {
    return t.bound === 'deadline' ? `${label}前${span}須完成` : `${label}前${span}起可開始`;
  }
  if (t.bound === 'deadline') return `${label}後${span}內`;
  return amount === 0 ? `${label}當日起` : `${label}後${span}起`;
}

export function stepApplies(step: PlanStep, a: Answers): boolean {
  const f = step.appliesTo;
  if (!f) return true;
  const ok = <T,>(list: readonly T[] | undefined, v: T | undefined) => !list || v === undefined || list.includes(v);
  return ok(f.roles, a.role) && ok(f.insurance, a.insurance) && ok(f.counties, a.county) && ok(f.incomeBands, a.incomeBand);
}

function shift(date: string, o: DatedTiming['offset']): string {
  const n = o.direction === 'before' ? -o.amount : o.amount;
  if (o.unit === 'days') return addDays(date, n);
  if (o.unit === 'weeks') return addDays(date, n * 7);
  return addMonths(date, n);
}

type Resolved = 'skip' | { date: string | null; estimated: boolean };

function resolveAnchor(anchor: DatedTiming['anchor'], a: Answers): Resolved {
  if (anchor === 'birthDate') {
    if (a.birthDate) return { date: a.birthDate, estimated: false };
    if (a.dueDate) return { date: a.dueDate, estimated: true };
    return { date: null, estimated: false };
  }
  if (a.birthDate) return 'skip';
  return { date: a.dueDate ?? null, estimated: false };
}

function statusOf(t: DatedTiming, date: string, today: string): StepStatus {
  const diff = daysBetween(today, date);
  if (t.bound === 'opens') return diff <= 0 ? 'open' : 'upcoming';
  if (diff < 0) return 'overdue';
  return diff <= SOON_DAYS ? 'soon' : 'upcoming';
}

function byDate(x: TimelineItem, y: TimelineItem): number {
  if (x.date === y.date) return 0;
  if (x.date === null) return 1;
  if (y.date === null) return -1;
  return x.date < y.date ? -1 : 1;
}

export function buildTimeline(plan: Plan, answers: Answers, today: string): Timeline {
  const byPhase = new Map<string, TimelineItem[]>();
  for (const step of plan.steps) {
    if (!stepApplies(step, answers)) continue;
    let item: TimelineItem;
    if (step.timing.kind === 'none') {
      item = { step, date: null, estimated: false, status: 'undated', rule: null };
    } else {
      const t = step.timing;
      const anchor = resolveAnchor(t.anchor, answers);
      if (anchor === 'skip') continue;
      if (anchor.date === null) {
        item = { step, date: null, estimated: false, status: 'undated', rule: ruleText(t) };
      } else {
        const date = shift(anchor.date, t.offset);
        item = { step, date, estimated: anchor.estimated, status: statusOf(t, date, today), rule: ruleText(t) };
      }
    }
    byPhase.set(step.phase, [...(byPhase.get(step.phase) ?? []), item]);
  }

  const phases: TimelinePhase[] = [];
  for (const ph of plan.phases) {
    const list = byPhase.get(ph.id);
    if (list && list.length > 0) phases.push({ id: ph.id, label: ph.label, items: [...list].sort(byDate) });
  }
  const all = phases.flatMap((p) => p.items);
  const upcoming = all.filter((i) => i.date !== null && (i.status === 'soon' || i.status === 'upcoming')).sort(byDate);
  return { phases, total: all.length, next: upcoming[0] ?? null };
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/planner.test.ts && npm test && npm run typecheck`
Expected: all PASS, typecheck clean. (If `<T,>` upsets the TypeScript parser, rewrite that single generic arrow as a `function ok<T>(...)`; behaviour must stay the same.)

- [ ] **Step 5: Commit**

```bash
git add src/lib/planner.ts tests/planner.test.ts
git commit -m "feat: add the plan timeline engine" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Calendar export

**Files:**
- Create: `src/lib/ics.ts`
- Test: `tests/ics.test.ts`

**Interfaces:**
- Consumes: `TimelineItem` (Task 4), `addDays` (Task 1).
- Produces:
  - `escapeIcs(s: string): string`
  - `foldLine(line: string): string` — folds physical lines longer than 75 UTF-8 bytes with `\r\n ` (a continuation line holds at most 74 bytes of content), never splitting a character.
  - `buildIcs(items: TimelineItem[], opts: { planName: string; now: string }): string | null` — `now` is an ISO timestamp such as `2026-12-10T08:00:00.000Z`. Returns `null` when no item has a date or every dated item is `overdue`. Output uses CRLF line endings and ends with a CRLF.

- [ ] **Step 1: Write the failing test** — `tests/ics.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildIcs, escapeIcs, foldLine } from '../src/lib/ics';
import { planSchema } from '../src/lib/plan-schema';
import { buildTimeline, type Answers } from '../src/lib/planner';
import { makePlan } from './helpers';

const plan = planSchema.parse(makePlan());
const NOW = '2026-12-10T08:00:00.000Z';
const TODAY = '2027-03-01';
const timeline = (a: Answers) => buildTimeline(plan, a, TODAY).phases.flatMap((p) => p.items);
const unfold = (s: string) => s.replace(/\r\n /g, '');

describe('escapeIcs', () => {
  it('escapes backslash, semicolon, comma and newlines', () => {
    expect(escapeIcs('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });
});

describe('foldLine', () => {
  it('leaves short lines alone', () => {
    expect(foldLine('SUMMARY:short')).toBe('SUMMARY:short');
  });
  it('folds long CJK lines within 75 bytes and unfolds back to the original', () => {
    const line = `DESCRIPTION:${'測試中文內容'.repeat(20)}`;
    const folded = foldLine(line);
    const enc = new TextEncoder();
    for (const part of folded.split('\r\n')) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toBe(line);
  });
});

describe('buildIcs', () => {
  const opts = { planName: '範例生育規劃（測試用）', now: NOW };

  it('returns null when nothing has a date', () => {
    expect(buildIcs(timeline({ role: 'mother' }), opts)).toBeNull();
  });

  it('returns null when every dated item is overdue', () => {
    const only = timeline({ role: 'mother', birthDate: '2026-01-01' }).filter((i) => i.step.id === 'register-birth');
    expect(only[0].status).toBe('overdue');
    expect(buildIcs(only, opts)).toBeNull();
  });

  it('emits one all-day event per dated, non-overdue item with CRLF endings', () => {
    const ics = buildIcs(timeline({ role: 'mother', dueDate: '2027-06-15' }), opts)!;
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/\n/g)!.length).toBe(ics.match(/\r\n/g)!.length);
    const text = unfold(ics);
    expect((text.match(/BEGIN:VEVENT/g) ?? []).length).toBe(3);
    expect(text).toContain('DTSTAMP:20261210T080000Z');
    expect(text).toContain('DTSTART;VALUE=DATE:20270516');
    expect(text).toContain('DTEND;VALUE=DATE:20270517');
    expect(text).toContain('UID:prepare-leave-20270516@nowgist');
    expect(text).toContain('SUMMARY:提出請假申請（測試）（預產期前30天須完成）');
  });

  it('notes in the description when a date is estimated from the due date', () => {
    const text = unfold(buildIcs(timeline({ role: 'mother', dueDate: '2027-06-15' }), opts)!);
    expect(text).toContain('日期依預產期估算');
    expect(text).toContain('以主管機關公告為準');
  });

  it('skips overdue items but keeps the others', () => {
    const text = unfold(buildIcs(timeline({ role: 'mother', birthDate: '2026-12-01' }), opts)!);
    expect((text.match(/BEGIN:VEVENT/g) ?? []).length).toBe(1);
    expect(text).toContain('UID:maternity-grant-20270601@nowgist');
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/ics.test.ts`
Expected: FAIL (cannot resolve `../src/lib/ics`).

- [ ] **Step 3: Implement** — `src/lib/ics.ts`:

```ts
import { addDays } from './dates';
import type { TimelineItem } from './planner';

export function escapeIcs(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      parts.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // a continuation line starts with one space
    }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

const compact = (date: string) => date.replace(/-/g, '');

export function buildIcs(items: TimelineItem[], opts: { planName: string; now: string }): string | null {
  const dated = items.filter((i) => i.date !== null && i.status !== 'overdue');
  if (dated.length === 0) return null;
  const stamp = opts.now.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NowGist//Planner//ZH',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcs(opts.planName)}`,
  ];
  for (const item of dated) {
    const date = item.date as string;
    const summary = `${item.step.title}${item.rule ? `（${item.rule}）` : ''}`;
    const description = `${item.step.summary}${item.estimated ? '（日期依預產期估算）' : ''}（以主管機關公告為準）`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.step.id}-${compact(date)}@nowgist`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
```

- [ ] **Step 4: Run to verify it passes**

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/ics.test.ts && npm test && npm run typecheck`
Expected: all PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/lib/ics.ts tests/ics.test.ts
git commit -m "feat: add .ics calendar export" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Plan page, smoke checks and browser verification

**Files:**
- Create: `src/pages/zh-tw/plan/[id].astro`
- Modify: `src/lib/smoke.ts`, `scripts/smoke.ts`, `package.json`
- Test: additions to `tests/smoke.test.ts`

**Interfaces:**
- Consumes: `loadPlans`, `loadSubsidies`, `buildTimeline`, `buildIcs`, `Answers`, `TimelineItem`, `StepStatus`, `ROLE_LABELS`, `INSURANCE_LABELS`, `INCOME_LABELS`, `COUNTIES`.
- Produces: `planFormsAreInert(distDir: string, planIds: string[]): string[]` in `src/lib/smoke.ts`; the page at `/zh-tw/plan/<id>/`.

- [ ] **Step 1: Write the failing smoke tests** — in `tests/smoke.test.ts` add `planFormsAreInert` to the existing import from `../src/lib/smoke`, then append (reuse the file's existing `site()` helper):

```ts
describe('planFormsAreInert', () => {
  const page = (button: string, header = '') => `<html>${header}<form id="plan-form">${button}</form></html>`;
  it('passes when the plan form submit button is disabled', () => {
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit" disabled>看時間軸</button>') });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([]);
  });
  it('fails when the submit button is enabled', () => {
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit">看時間軸</button>') });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([
      'plan page zh-tw/plan/sample-birth/index.html: submit button must be disabled in static HTML',
    ]);
  });
  it('fails when the plan page is missing', () => {
    const dir = site({});
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual(['plan page missing: zh-tw/plan/sample-birth/index.html']);
  });
  it('ignores the header search form', () => {
    const header = '<form data-search><button type="submit">搜尋</button></form>';
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit" disabled>看時間軸</button>', header) });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([]);
  });
  it('checks nothing when there are no plans', () => {
    expect(planFormsAreInert(site({}), [])).toEqual([]);
  });
});
```

Run: `source ~/.nvm/nvm.sh && nvm use 22 && npx vitest run tests/smoke.test.ts`
Expected: FAIL (`planFormsAreInert` is not exported).

- [ ] **Step 2: Implement the smoke helper** — in `src/lib/smoke.ts` add the function below. Do not change `checkFormIsInert`.

```ts
export function planFormsAreInert(distDir: string, planIds: string[]): string[] {
  const problems: string[] = [];
  for (const id of planIds) {
    const rel = `zh-tw/plan/${id}/index.html`;
    const file = join(distDir, rel);
    if (!existsSync(file)) {
      problems.push(`plan page missing: ${rel}`);
      continue;
    }
    const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
    if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
      problems.push(`plan page ${rel}: submit button must be disabled in static HTML`);
    }
  }
  return problems;
}
```

In `scripts/smoke.ts`: add `import { loadPlans } from '../src/lib/plans';` and `planFormsAreInert` to the smoke import; after `const all = loadSubsidies();` add `const plans = loadPlans();`; add `...plans.map((p) => `zh-tw/plan/${p.id}/index.html`),` to the `extra` array; and next to the existing `for (const p of inert)` error lines add:

```ts
const planInert = planFormsAreInert(distDir, plans.map((p) => p.id));
for (const p of planInert) console.error(`✗ ${p}`);
```

and make sure the failure condition that decides the exit code also includes `planInert.length` (read the end of the file and add it to the existing OR chain, keeping the success message unchanged). Note: because `extra` already reports a missing plan page, `planFormsAreInert` will also report it; that duplicate is acceptable.

In `package.json` change the `build:fixtures` script to `"PLANS_DIR=tests/fixtures/plans DATA_DIR=tests/fixtures/site astro build --outDir dist-fixtures"`.

- [ ] **Step 3: Create the page** — `src/pages/zh-tw/plan/[id].astro`:

```astro
---
import Base from '../../../layouts/Base.astro';
import { INCOME_LABELS, INSURANCE_LABELS, ROLE_LABELS } from '../../../lib/labels';
import { loadSubsidies } from '../../../lib/load';
import { loadPlans } from '../../../lib/plans';
import { COUNTIES } from '../../../lib/schema';

export function getStaticPaths() {
  const subsidies = new Map(loadSubsidies().map((s) => [s.id, s]));
  return loadPlans().map((plan) => ({
    params: { id: plan.id },
    props: {
      plan,
      subsidies: Object.fromEntries(
        plan.steps.flatMap((s) => {
          const sub = s.subsidyId ? subsidies.get(s.subsidyId) : undefined;
          return sub ? [[sub.id, { name: sub.name, agency: sub.agency, amount: sub.amount }]] : [];
        }),
      ),
    },
  }));
}

const { plan, subsidies } = Astro.props;
const dates = plan.steps.map((s) => s.lastVerified).sort();
const verified = dates[0] === dates[dates.length - 1] ? dates[0] : `${dates[0]} 至 ${dates[dates.length - 1]}`;
const payload = JSON.stringify({ plan, subsidies }).replace(/</g, '\\u003c');
---
<Base title={`${plan.name} | NowGist`} description="輸入預產期或出生日，依官方公告列出每一項要處理的期限與可領補助。輸入的內容只在你的瀏覽器處理，不會上傳。" lang="zh-Hant-TW">
  <h1>{plan.name}</h1>
  <p>輸入預產期或出生日，依官方公告算出每一項要在哪天前處理。<strong>你輸入的內容只在這個瀏覽器中運算，不會上傳或儲存。</strong></p>

  <noscript><p class="notice">此工具需要啟用 JavaScript 才能使用；你輸入的內容不會被送出。</p></noscript>

  <form id="plan-form" autocomplete="off">
    <fieldset>
      <legend>我是</legend>
      {Object.entries(ROLE_LABELS).map(([v, l], i) => (
        <label><input type="radio" name="role" value={v} checked={i === 0} /> {l}</label>
      ))}
    </fieldset>
    <fieldset>
      <legend>日期基準</legend>
      <label><input type="radio" name="mode" value="due" checked /> 還沒生，填預產期</label>
      <label><input type="radio" name="mode" value="birth" /> 已出生，填出生日</label>
    </fieldset>
    <p><label><span id="plan-date-label">預產期</span> <input name="date" type="date" /></label></p>
    <p><label>設籍縣市
      <select name="county">
        <option value="">（不確定／不填）</option>
        {COUNTIES.map((c) => <option value={c}>{c}</option>)}
      </select></label></p>
    <p><label>投保身分
      <select name="insurance">
        <option value="">（不確定／不填）</option>
        {Object.entries(INSURANCE_LABELS).map(([v, l]) => <option value={v}>{l}</option>)}
      </select></label></p>
    <p><label>所得級距
      <select name="incomeBand">
        <option value="">（不確定／不填）</option>
        {Object.entries(INCOME_LABELS).map(([v, l]) => <option value={v}>{l}</option>)}
      </select></label></p>
    <p><button type="submit" disabled>看時間軸</button></p>
  </form>

  <p id="plan-error" class="notice" role="alert" hidden></p>
  <div id="plan-results" aria-live="polite"></div>

  <p class="notice">資料依官方公告整理，核對日期：{verified}。結果僅供參考，以主管機關公告為準；特殊情況與需個案審查的項目未納入。</p>

  <script is:inline type="application/json" id="plan-data" set:html={payload}></script>
</Base>

<style is:global>
  .plan-summary { font-weight: 600; }
  .plan-phase { margin-top: 1.5rem; }
  .plan-card { border: 1px solid #c8d0da; border-left-width: 6px; border-radius: 4px; padding: 0.6rem 0.9rem; margin: 0.6rem 0; }
  .plan-card h3 { margin: 0 0 0.25rem; font-size: 1.05rem; }
  .plan-card p { margin: 0.25rem 0; }
  .plan-badge { display: inline-block; font-size: 0.8rem; padding: 0 0.4rem; border-radius: 3px; margin-right: 0.4rem; }
  .plan-overdue { border-left-color: #55606e; } .plan-overdue .plan-badge { background: #e6e9ee; color: #3d4752; }
  .plan-soon { border-left-color: #b35c00; } .plan-soon .plan-badge { background: #fff1de; color: #8a4500; }
  .plan-upcoming, .plan-open { border-left-color: #1a7a43; } .plan-upcoming .plan-badge, .plan-open .plan-badge { background: #e2f4ea; color: #14602f; }
  .plan-undated { border-left-color: #1d4f91; } .plan-undated .plan-badge { background: #e3edfa; color: #1d4f91; }
  .plan-actions { display: flex; gap: 0.6rem; flex-wrap: wrap; margin: 0.8rem 0; }
  @media print {
    .site-header, .site-footer, #plan-form, .plan-actions { display: none !important; }
    .plan-card { break-inside: avoid; }
  }
</style>

<script>
  import { buildIcs } from '../../../lib/ics';
  import { INSURANCE_LABELS, ROLE_LABELS } from '../../../lib/labels';
  import type { Plan } from '../../../lib/plan-schema';
  import { buildTimeline, type Answers, type StepStatus, type TimelineItem } from '../../../lib/planner';

  interface SubsidyLite { name: string; agency: string; amount: string }
  const raw = document.getElementById('plan-data')?.textContent;
  const data = raw ? (JSON.parse(raw) as { plan: Plan; subsidies: Record<string, SubsidyLite> }) : null;
  const form = document.getElementById('plan-form') as HTMLFormElement | null;
  const out = document.getElementById('plan-results') as HTMLElement | null;
  const errorBox = document.getElementById('plan-error') as HTMLElement | null;
  const dateLabel = document.getElementById('plan-date-label') as HTMLElement | null;

  const STATUS_TEXT: Record<StepStatus, string> = {
    overdue: '已過期',
    soon: '30 天內到期',
    upcoming: '還有時間',
    open: '已開放',
    undated: '期限請洽主管機關',
  };

  function el(tag: string, text?: string, cls?: string): HTMLElement {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }

  function dateLine(i: TimelineItem): string {
    if (!i.date) return '期限請洽主管機關';
    const t = i.step.timing;
    const tail = t.kind === 'dated' && t.bound === 'opens' ? ' 起' : ' 前';
    return `${i.date}${tail}${i.estimated ? '（以預產期估算）' : ''}`;
  }

  function appliesText(i: TimelineItem): string {
    const f = i.step.appliesTo;
    if (!f) return '';
    const parts: string[] = [];
    if (f.roles) parts.push(f.roles.map((r) => ROLE_LABELS[r]).join('、'));
    if (f.insurance) parts.push(f.insurance.map((x) => INSURANCE_LABELS[x]).join('、'));
    if (f.counties) parts.push(f.counties.join('、'));
    if (f.incomeBands) parts.push(f.incomeBands.map((b) => ({ low: '低收入戶', midlow: '中低收入戶', general: '一般戶' })[b]).join('、'));
    return parts.length ? `適用：${parts.join('｜')}` : '';
  }

  function card(i: TimelineItem, subsidies: Record<string, SubsidyLite>): HTMLElement {
    const c = el('article', undefined, `plan-card plan-${i.status}`);
    c.appendChild(el('h3', i.step.title));
    const p = el('p');
    p.appendChild(el('span', STATUS_TEXT[i.status], 'plan-badge'));
    p.appendChild(el('strong', dateLine(i)));
    c.appendChild(p);
    if (i.rule) c.appendChild(el('p', `算法：${i.rule}`));
    c.appendChild(el('p', i.step.summary));
    const applies = appliesText(i);
    if (applies) c.appendChild(el('p', applies));
    const sub = i.step.subsidyId ? subsidies[i.step.subsidyId] : undefined;
    if (sub && i.step.subsidyId) {
      const line = el('p', `${sub.name}｜${sub.agency}｜${sub.amount} `);
      const a = el('a', '補助詳細') as HTMLAnchorElement;
      a.href = `/zh-tw/subsidies/${i.step.subsidyId}/`;
      line.appendChild(a);
      c.appendChild(line);
    }
    if (i.step.evidence) {
      const line = el('p');
      const a = el('a', '官方出處（開新分頁）') as HTMLAnchorElement;
      a.href = i.step.evidence.sourceUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      line.appendChild(a);
      c.appendChild(line);
    }
    return c;
  }

  if (data && form && out && errorBox) {
    const { plan, subsidies } = data;
    const submit = form.querySelector('button[type="submit"]') as HTMLButtonElement | null;
    const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());

    const field = (name: string): string => {
      const v = new FormData(form).get(name);
      return typeof v === 'string' ? v : '';
    };
    const syncMode = () => {
      if (dateLabel) dateLabel.textContent = field('mode') === 'birth' ? '出生日' : '預產期';
    };
    form.addEventListener('change', (ev) => {
      if ((ev.target as HTMLInputElement).name === 'mode') syncMode();
    });

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      errorBox.hidden = true;
      const date = field('date');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        errorBox.textContent = `請先填${field('mode') === 'birth' ? '出生日' : '預產期'}。`;
        errorBox.hidden = false;
        out.replaceChildren();
        return;
      }
      const answers: Answers = { role: field('role') === 'father' ? 'father' : 'mother' };
      if (field('mode') === 'birth') answers.birthDate = date;
      else answers.dueDate = date;
      if (field('county')) answers.county = field('county') as Answers['county'];
      if (field('insurance')) answers.insurance = field('insurance') as Answers['insurance'];
      if (field('incomeBand')) answers.incomeBand = field('incomeBand') as Answers['incomeBand'];

      const tl = buildTimeline(plan, answers, todayStr);
      const nodes: HTMLElement[] = [];
      if (tl.total === 0) {
        nodes.push(el('p', '依你填的條件，目前沒有需要處理的項目。'));
      } else {
        const summary = tl.next
          ? `共 ${tl.total} 項要處理；最近一項：${dateLine(tl.next)}　${tl.next.step.title}`
          : `共 ${tl.total} 項要處理。`;
        nodes.push(el('p', summary, 'plan-summary'));

        const all = tl.phases.flatMap((p) => p.items);
        const ics = buildIcs(all, { planName: plan.name, now: new Date().toISOString() });
        const actions = el('div', undefined, 'plan-actions');
        if (ics) {
          const exportBtn = el('button', '匯出到日曆（.ics）') as HTMLButtonElement;
          exportBtn.type = 'button';
          exportBtn.addEventListener('click', () => {
            const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
            const a = document.createElement('a');
            a.href = url;
            a.download = `${plan.id}.ics`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
          });
          actions.appendChild(exportBtn);
        }
        const printBtn = el('button', '列印') as HTMLButtonElement;
        printBtn.type = 'button';
        printBtn.addEventListener('click', () => window.print());
        actions.appendChild(printBtn);
        nodes.push(actions);

        for (const phase of tl.phases) {
          const section = el('section', undefined, 'plan-phase');
          section.appendChild(el('h2', phase.label));
          for (const item of phase.items) section.appendChild(card(item, subsidies));
          nodes.push(section);
        }
      }
      out.replaceChildren(...nodes);
    });

    if (submit) submit.disabled = false;
  }
</script>
```

- [ ] **Step 4: Run the automated checks**

Run:
```bash
source ~/.nvm/nvm.sh && nvm use 22 && export NOWGIST_TODAY=2026-12-10
npx vitest run tests/smoke.test.ts && npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist
```
Expected: all PASS. The normal build has no plan page (no `data/plans`), so `ls dist/zh-tw/plan` must fail with "No such file" and smoke prints its usual success line.

Then build with the fixture plan:
```bash
source ~/.nvm/nvm.sh && nvm use 22 && export NOWGIST_TODAY=2026-12-10
PLANS_DIR=tests/fixtures/plans DATA_DIR=tests/fixtures/site npm run build -- --outDir dist-fixtures
PLANS_DIR=tests/fixtures/plans DATA_DIR=tests/fixtures/site npm run smoke -- dist-fixtures
```
Expected: `dist-fixtures/zh-tw/plan/sample-birth/index.html` exists; smoke passes (if smoke fails for a reason unrelated to the plan page, e.g. fixture subsidies lacking something the main smoke expects, report the exact output instead of changing unrelated checks). Confirm `dist-fixtures` is git-ignored (`git status` must not list it); if it is not, add `dist-fixtures/` to `.gitignore`.

- [ ] **Step 5: Verify in a real browser** (headless Chromium via playwright-core, as in earlier work: `/tmp/claude-1000/s/683543053449/scratchpad/pw/` with `LD_LIBRARY_PATH=/tmp/claude-1000/s/683543053449/scratchpad/libs/root/usr/lib/x86_64-linux-gnu`; if those are gone, say so and use any available headless browser; no CJK fonts, so judge layout only). Serve `dist-fixtures` with `npx astro preview --outDir dist-fixtures --port 4331` (stop it when done) or any static server, then check on `/zh-tw/plan/sample-birth/`:
  1. Static HTML: the submit button is disabled; with JS on it becomes enabled.
  2. Submit with no date → the error paragraph shows, no timeline.
  3. Mother, due date `2027-06-15` (today in the fixture build is the real clock, so assert structure, not statuses): three phase headings, cards exist, every card has a badge and a date line, the `<a>` evidence links have `target="_blank"` and `rel="noopener noreferrer"`.
  4. Switch to 已出生 → the label changes to 出生日; enter a birth date → the 懷孕期 phase disappears.
  5. Choose 爸爸 → the 父親 step (陪產假（測試）) appears and the mother-only step disappears.
  6. Click 匯出到日曆 → a download named `sample-birth.ics` starts and its text begins with `BEGIN:VCALENDAR` (capture via Playwright's download event).
  7. No network request carries the typed date: record all requests during steps 3–6 and assert none contains the date string or a query string.
  8. At 390 px width nothing overflows horizontally.
  Stop any server you started. Append the results to the task report.

- [ ] **Step 6: Commit**

```bash
git add src/pages/zh-tw/plan src/lib/smoke.ts scripts/smoke.ts package.json tests/smoke.test.ts
git status --short   # nothing unexpected; no data/ files, no dist-fixtures
git commit -m "feat: add the plan page, smoke checks and fixture build" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
```

---

## Not in this plan (separate follow-ups)

- `data/plans/birth.json` and the research PRs (產假與陪產假, 育嬰留停, 出生登記與健保加保, 預防接種與新生兒篩檢, application windows of existing subsidies). They need verbatim quotes from official pages and ship as data PRs that are not merged without the owner's say-so.
- Adding the planner to the nav and homepage (after `birth.json` is merged).
- Other planners (被資遣了, 退休, 身心障礙).
