# NowGist 補助區（第一區）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 建出 NowGist 的第一區：台灣補助與福利的靜態網站，含資格檢查工具、資料驗證、每日抓取與 agent 起草的審核流程、CI 與部署。

**Architecture:** Astro 靜態網站，補助資料是 `data/subsidies/*.json`，建置時以 zod 驗證，驗證失敗即建置失敗。資格檢查是純函式，在瀏覽器端執行。每日由 Claude Code 雲端排程任務執行抓取腳本，比對官方頁面雜湊，有變更時由 agent 起草資料並開 Pull Request，人工合併後 Cloudflare Pages 自動部署。

**Tech Stack:** Node 22、Astro 6、TypeScript、zod、cheerio、vitest、tsx、GitHub Actions、Cloudflare Pages。

**Spec:** `docs/superpowers/specs/2026-12-09-subsidy-site-design.md`

## Global Constraints

- 靜態網站（Astro + TypeScript），部署在 Cloudflare Pages，使用自己的網域；無資料庫、無會員、不儲存使用者資料。
- 資格檢查純瀏覽器端運算，答案不外傳、不儲存。
- 網站品牌與介面用英文；補助區為繁體中文，網址前綴 `/zh-tw/`。
- 資格檢查結果只有三種：`likely`（可能符合）、`verify`（需要再確認）、`no`（不符合）；程式無法判斷的條件一律歸 `verify` 並說明原因。
- 每個結果與詳細頁都要有「以主管機關審核為準」聲明，網站標示為民間整理、非政府網站。
- 資料檔缺少來源網址、金額、截止日（若有）、核對日期，或關鍵數值缺少原文依據，建置即失敗（`status: needs-review` 的資料檔例外，且不會公開顯示）。
- 超過 90 天未核對的補助，頁面顯示「資料可能已過時」。
- 抓取失敗：跳過並記錄，不動現有資料；同一來源連續失敗 3 天須通知使用者。
- agent 無法判斷時標記 `needs-review`，不填猜測值；官方內容變更以 PR 標明，不靜默覆蓋。
- 起草由 Claude Code 雲端排程任務執行，不使用 AI API。agent 不得合併 PR，只有使用者能合併。
- 每個 PR 必須通過 CI（驗證、測試、建置、煙霧測試）才能合併。
- 第一批資料：約 10–20 項補助、2–3 個官方來源。測試與開發用的範例資料只放在 `tests/fixtures/`，絕不放進 `data/subsidies/`。
- commit 作者為 `tmwf1475 <115680765+tmwf1475@users.noreply.github.com>`（已設在本 repo），commit 結尾附 `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`。金鑰與 token 不得進 repo。
- 廣告：網站有足夠已審核內容後才申請 AdSense；廣告不放在資格檢查按鈕旁。本計畫不實作廣告。
- 新聞區的版權規則（只發原創摘要、附原文連結）屬於第二區，本計畫不實作。

---

## File Structure

```
nowgist/
├── .github/workflows/ci.yml          # CI（Task 10）
├── .gitignore                        # 已存在，Task 1 補 dist-fixtures/
├── .nvmrc                            # Node 版本（Task 1）
├── CLAUDE.md                         # agent 規則（Task 12）
├── README.md                         # Task 1
├── astro.config.mjs                  # Task 1
├── package.json / tsconfig.json / vitest.config.ts   # Task 1
├── sources.json                      # 官方來源清單（Task 2 起、Task 11 補）
├── data/
│   ├── subsidies/                    # 真實資料，一項一檔（Task 13 才有內容）
│   └── state/{snapshots,failures}.json   # 抓取狀態（Task 11）
├── docs/agent/DRAFTING.md            # 排程任務的起草指示（Task 12）
├── public/{favicon.svg,robots.txt}
├── scripts/                          # 薄薄的進入點，邏輯都在 src/lib
│   ├── probe-sources.ts  validate-data.ts  fetch-sources.ts  smoke.ts
├── src/
│   ├── lib/
│   │   ├── schema.ts        # zod schema、常數、型別（Task 3）
│   │   ├── validate.ts      # validateDir（Task 3）
│   │   ├── dates.ts         # 過時／截止判斷（Task 4）
│   │   ├── eligibility.ts   # evaluate()（Task 5）
│   │   ├── profile.ts       # buildProfile()（Task 5）
│   │   ├── labels.ts        # 中文標籤（Task 6）
│   │   ├── load.ts          # loadSubsidies()（Task 6）
│   │   ├── probe.ts         # classifyProbe()（Task 2）
│   │   ├── smoke.ts         # 連結與必要頁面檢查（Task 9）
│   │   └── snapshot.ts      # 抓取、雜湊、比對、失敗計數（Task 11）
│   ├── layouts/Base.astro
│   └── pages/
│       ├── index.astro  about.astro  privacy.astro
│       └── zh-tw/{index.astro, check.astro, subsidies/[slug].astro}
└── tests/
    ├── helpers.ts  fixtures/site/*.json
    └── *.test.ts
```

---

### Task 1: 工具鏈與專案骨架

**Files:**
- Create: `.nvmrc`, `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, `README.md`, `src/pages/index.astro`, `data/subsidies/.gitkeep`
- Modify: `.gitignore`

**Interfaces:**
- Produces: npm scripts `dev`、`build`、`build:fixtures`、`test`、`validate`、`probe`、`fetch`、`smoke`；後面所有 Task 都靠這些。

本機目前是 Node 20，但 Astro 6 需要 Node >= 22.12，所以先升級 Node。

- [ ] **Step 1: 安裝 Node 22（需要使用者在終端機執行，我不代為執行）**

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# 重新開啟終端機後：
nvm install 22
node -v
```
Expected: `v22.x.x`（22.12 以上）。若 nvm 版本號已過時，以 https://github.com/nvm-sh/nvm 的最新安裝指令為準。

- [ ] **Step 2: 建立設定檔**

`.nvmrc`:
```
22
```

`package.json`:
```json
{
  "name": "nowgist",
  "private": true,
  "type": "module",
  "engines": { "node": ">=22.12.0" },
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "build:fixtures": "DATA_DIR=tests/fixtures/site astro build --outDir dist-fixtures",
    "preview": "astro preview",
    "test": "vitest run",
    "validate": "tsx scripts/validate-data.ts",
    "probe": "tsx scripts/probe-sources.ts",
    "fetch": "tsx scripts/fetch-sources.ts",
    "smoke": "tsx scripts/smoke.ts"
  }
}
```

`tsconfig.json`:
```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist", "dist-fixtures", "node_modules"]
}
```

`astro.config.mjs`:
```js
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://nowgist.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'] },
});
```

`README.md`:
```markdown
# NowGist

The gist of what you need to know, now. Static site (Astro) — first section: Taiwan subsidies & welfare (`/zh-tw/`).

- Design: `docs/superpowers/specs/`
- Plan: `docs/superpowers/plans/`
- Data: `data/subsidies/*.json` (validated at build time)
- Run `npm run validate && npm test && npm run build` before opening a PR.
```

`src/pages/index.astro`（暫時的最小頁面，Task 8 會換成正式首頁）:
```astro
---
---
<html lang="en">
  <head><meta charset="utf-8" /><title>NowGist</title></head>
  <body><h1>NowGist</h1></body>
</html>
```

`data/subsidies/.gitkeep`: 空檔案。

在 `.gitignore` 最後加一行：
```
dist-fixtures/
```

- [ ] **Step 3: 安裝套件**

```bash
npm install astro@6.4.8 zod cheerio
npm install -D vitest tsx typescript
```
Expected: 安裝成功並產生 `package-lock.json`，沒有 `EBADENGINE` 警告。

- [ ] **Step 4: 驗證建置能跑**

Run: `npm run build`
Expected: 成功，產生 `dist/index.html`。

Run: `npx vitest run`
Expected: 因為還沒有測試檔而顯示 "No test files found"（exit code 1）。這是預期的，Task 3 會加入第一個測試。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Astro + TypeScript project on Node 22" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 2: 官方來源連線探測

目的：實測哪些政府網站連得到、是否擋自動化請求。結果會決定排程要跑在雲端還是本機。

**Files:**
- Create: `sources.json`, `src/lib/probe.ts`, `scripts/probe-sources.ts`, `tests/probe.test.ts`, `docs/source-probe.md`

**Interfaces:**
- Produces: `classifyProbe(status: number | null): 'ok' | 'redirect' | 'blocked' | 'error'`；`sources.json` 的格式 `{ id: string; name: string; url: string; selector?: string }[]`（Task 11 會用到）。

- [ ] **Step 1: 寫失敗的測試**

`tests/probe.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { classifyProbe } from '../src/lib/probe';

describe('classifyProbe', () => {
  it('treats 2xx as ok', () => {
    expect(classifyProbe(200)).toBe('ok');
    expect(classifyProbe(204)).toBe('ok');
  });
  it('treats 3xx as redirect', () => {
    expect(classifyProbe(301)).toBe('redirect');
    expect(classifyProbe(302)).toBe('redirect');
  });
  it('treats 403, 429 and 451 as blocked', () => {
    expect(classifyProbe(403)).toBe('blocked');
    expect(classifyProbe(429)).toBe('blocked');
    expect(classifyProbe(451)).toBe('blocked');
  });
  it('treats other 4xx/5xx and network failure as error', () => {
    expect(classifyProbe(404)).toBe('error');
    expect(classifyProbe(500)).toBe('error');
    expect(classifyProbe(null)).toBe('error');
  });
});
```

- [ ] **Step 2: 確認測試失敗**

Run: `npx vitest run tests/probe.test.ts`
Expected: FAIL，找不到 `../src/lib/probe`。

- [ ] **Step 3: 實作**

`src/lib/probe.ts`:
```ts
export type ProbeResult = 'ok' | 'redirect' | 'blocked' | 'error';

export function classifyProbe(status: number | null): ProbeResult {
  if (status === null) return 'error';
  if (status >= 200 && status < 300) return 'ok';
  if (status >= 300 && status < 400) return 'redirect';
  if (status === 403 || status === 429 || status === 451) return 'blocked';
  return 'error';
}
```

`sources.json`（先放各部會首頁做連線測試；Task 11 會換成實際的公告列表頁）:
```json
[
  { "id": "mol", "name": "勞動部", "url": "https://www.mol.gov.tw/" },
  { "id": "mohw", "name": "衛生福利部", "url": "https://www.mohw.gov.tw/" },
  { "id": "moe", "name": "教育部", "url": "https://www.moe.gov.tw/" },
  { "id": "datagov", "name": "政府資料開放平臺", "url": "https://data.gov.tw/" }
]
```

`scripts/probe-sources.ts`:
```ts
import { readFileSync } from 'node:fs';
import { classifyProbe } from '../src/lib/probe';

export const USER_AGENT = 'NowGistBot/0.1 (+https://github.com/tmwf1475/nowgist)';

const sources: { id: string; name: string; url: string }[] = JSON.parse(
  readFileSync('sources.json', 'utf8'),
);

for (const s of sources) {
  const started = Date.now();
  let status: number | null = null;
  let finalUrl = s.url;
  try {
    const res = await fetch(s.url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });
    status = res.status;
    finalUrl = res.url;
  } catch {
    status = null;
  }
  const ms = Date.now() - started;
  console.log(`${s.id}\t${classifyProbe(status)}\t${status ?? 'ERR'}\t${ms}ms\t${finalUrl}`);
}
```

- [ ] **Step 4: 測試通過，並在本機實測**

Run: `npx vitest run tests/probe.test.ts`
Expected: PASS（4 tests）。

Run: `npm run probe`
Expected: 每個來源一行，格式 `id<TAB>結果<TAB>狀態碼<TAB>耗時<TAB>最終網址`。

- [ ] **Step 5: 記錄結果並 commit**

把 `npm run probe` 的輸出貼進 `docs/source-probe.md`，格式：
```markdown
# 來源連線探測

| 環境 | 日期 | 輸出 |
|---|---|---|
| 本機 (chieh-dev) | 2026-12-09 | （貼上輸出） |
| Claude Code 雲端 | （Task 12 補） | |
```

```bash
git add -A
git commit -m "feat: add source reachability probe" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 3: 補助資料 schema 與驗證

**Files:**
- Create: `src/lib/schema.ts`, `src/lib/validate.ts`, `scripts/validate-data.ts`, `tests/helpers.ts`, `tests/schema.test.ts`, `tests/validate.test.ts`

**Interfaces:**
- Produces（後面的 Task 都依賴這些名稱）:
  - 常數 `COUNTIES`（22 縣市）、`STATUSES`、`INCOME_BANDS`、`CATEGORIES`、`EVIDENCE_FIELDS`
  - 型別 `County`、`Status`、`IncomeBand`、`Category`、`Eligibility`、`Subsidy`
  - `eligibilitySchema`、`subsidySchema`
  - `validateDir(dir: string): { file: string; errors: string[] }[]`
  - 測試輔助 `makeSubsidy(overrides?: Record<string, unknown>)`

- [ ] **Step 1: 寫測試輔助與失敗的 schema 測試**

`tests/helpers.ts`:
```ts
export function makeSubsidy(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sample-rent',
    name: '範例租屋補助',
    agency: '範例機關',
    category: 'housing',
    sourceUrl: 'https://example.com/sample',
    summary: '這是測試用的範例補助摘要。',
    amount: '每月最高 3,000 元',
    deadline: '2026-12-31',
    howToApply: '至範例機關網站線上申請。',
    eligibility: {
      minAge: 20,
      counties: ['臺北市'],
      requiresRenting: true,
      manualChecks: ['需無自有住宅'],
    },
    lastVerified: '2026-12-01',
    status: 'active',
    evidence: [
      { field: 'amount', quote: '每月最高補助三千元' },
      { field: 'deadline', quote: '受理至十二月三十一日' },
      { field: 'minAge', quote: '年滿二十歲' },
      { field: 'counties', quote: '設籍臺北市' },
      { field: 'requiresRenting', quote: '於本市租屋' },
    ],
    ...overrides,
  };
}
```

`tests/schema.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { subsidySchema } from '../src/lib/schema';
import { makeSubsidy } from './helpers';

const messages = (input: unknown) => {
  const r = subsidySchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('subsidySchema', () => {
  it('accepts a complete valid subsidy', () => {
    expect(subsidySchema.safeParse(makeSubsidy()).success).toBe(true);
  });

  it('rejects an id that is not a lowercase slug', () => {
    expect(subsidySchema.safeParse(makeSubsidy({ id: 'Bad_ID' })).success).toBe(false);
  });

  it('rejects dates not in YYYY-MM-DD', () => {
    expect(subsidySchema.safeParse(makeSubsidy({ deadline: '2026/12/31' })).success).toBe(false);
    expect(subsidySchema.safeParse(makeSubsidy({ lastVerified: '12-01-2026' })).success).toBe(false);
  });

  it('rejects a county that does not exist', () => {
    const bad = makeSubsidy({ eligibility: { counties: ['火星市'] } });
    expect(subsidySchema.safeParse(bad).success).toBe(false);
  });

  it('requires evidence for the amount', () => {
    const bad = makeSubsidy({
      evidence: makeSubsidy().evidence.filter((e) => e.field !== 'amount'),
    });
    expect(messages(bad).join()).toContain('amount');
  });

  it('requires deadline evidence only when a deadline exists', () => {
    const noDeadlineEvidence = makeSubsidy().evidence.filter((e) => e.field !== 'deadline');
    expect(messages(makeSubsidy({ evidence: noDeadlineEvidence })).join()).toContain('deadline');
    expect(
      subsidySchema.safeParse(makeSubsidy({ deadline: null, evidence: noDeadlineEvidence })).success,
    ).toBe(true);
  });

  it('requires evidence for every eligibility criterion that is set', () => {
    const noAge = makeSubsidy().evidence.filter((e) => e.field !== 'minAge');
    expect(messages(makeSubsidy({ evidence: noAge })).join()).toContain('minAge');
  });

  it('rejects minAge greater than maxAge', () => {
    const bad = makeSubsidy({
      eligibility: { minAge: 70, maxAge: 60 },
      evidence: [
        { field: 'amount', quote: '每月最高補助三千元' },
        { field: 'deadline', quote: '受理至十二月三十一日' },
        { field: 'minAge', quote: '年滿七十歲' },
        { field: 'maxAge', quote: '未滿六十歲' },
      ],
    });
    expect(messages(bad).join()).toContain('minAge');
  });

  it('lets needs-review entries skip the evidence requirement', () => {
    const draft = makeSubsidy({ status: 'needs-review', evidence: [], amount: '待確認' });
    expect(subsidySchema.safeParse(draft).success).toBe(true);
  });

  it('defaults manualChecks to an empty list', () => {
    const r = subsidySchema.parse(makeSubsidy({ eligibility: { minAge: 20 } }));
    expect(r.eligibility.manualChecks).toEqual([]);
  });
});
```

- [ ] **Step 2: 確認測試失敗**

Run: `npx vitest run tests/schema.test.ts`
Expected: FAIL，找不到 `../src/lib/schema`。

- [ ] **Step 3: 實作 schema**

`src/lib/schema.ts`:
```ts
import { z } from 'zod';

export const COUNTIES = [
  '臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市', '基隆市', '新竹市', '嘉義市',
  '新竹縣', '苗栗縣', '彰化縣', '南投縣', '雲林縣', '嘉義縣', '屏東縣', '宜蘭縣', '花蓮縣',
  '臺東縣', '澎湖縣', '金門縣', '連江縣',
] as const;
export const STATUSES = ['student', 'worker', 'jobseeker', 'retiree', 'other'] as const;
export const INCOME_BANDS = ['low', 'midlow', 'general'] as const; // 低收入戶／中低收入戶／一般
export const CATEGORIES = ['housing', 'family', 'education', 'employment', 'senior', 'other'] as const;
export const EVIDENCE_FIELDS = [
  'amount', 'deadline', 'minAge', 'maxAge', 'counties', 'statuses',
  'requiresChildren', 'requiresRenting', 'incomeBands',
] as const;

export type County = (typeof COUNTIES)[number];
export type Status = (typeof STATUSES)[number];
export type IncomeBand = (typeof INCOME_BANDS)[number];
export type Category = (typeof CATEGORIES)[number];
export type EvidenceField = (typeof EVIDENCE_FIELDS)[number];

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD');

export const eligibilitySchema = z.object({
  minAge: z.number().int().min(0).max(120).optional(),
  maxAge: z.number().int().min(0).max(120).optional(),
  counties: z.array(z.enum(COUNTIES)).optional(),
  statuses: z.array(z.enum(STATUSES)).optional(),
  requiresChildren: z.boolean().optional(),
  requiresRenting: z.boolean().optional(),
  incomeBands: z.array(z.enum(INCOME_BANDS)).optional(),
  manualChecks: z.array(z.string().min(1)).default([]),
});
export type Eligibility = z.infer<typeof eligibilitySchema>;

const evidenceSchema = z.object({
  field: z.enum(EVIDENCE_FIELDS),
  quote: z.string().min(4),
});

export const subsidySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id must be a lowercase slug'),
    name: z.string().min(1),
    agency: z.string().min(1),
    category: z.enum(CATEGORIES),
    sourceUrl: z.string().url(),
    summary: z.string().min(10),
    amount: z.string().min(1),
    deadline: isoDate.nullable(),
    howToApply: z.string().min(1),
    eligibility: eligibilitySchema,
    lastVerified: isoDate,
    status: z.enum(['active', 'expired', 'needs-review']),
    evidence: z.array(evidenceSchema),
  })
  .superRefine((s, ctx) => {
    const e = s.eligibility;
    if (e.minAge !== undefined && e.maxAge !== undefined && e.minAge > e.maxAge) {
      ctx.addIssue({ code: 'custom', path: ['eligibility'], message: 'minAge must not exceed maxAge' });
    }
    if (s.status === 'needs-review') return;

    const needed: EvidenceField[] = ['amount'];
    if (s.deadline !== null) needed.push('deadline');
    if (e.minAge !== undefined) needed.push('minAge');
    if (e.maxAge !== undefined) needed.push('maxAge');
    if (e.counties !== undefined) needed.push('counties');
    if (e.statuses !== undefined) needed.push('statuses');
    if (e.requiresChildren !== undefined) needed.push('requiresChildren');
    if (e.requiresRenting !== undefined) needed.push('requiresRenting');
    if (e.incomeBands !== undefined) needed.push('incomeBands');

    const have = new Set(s.evidence.map((x) => x.field));
    for (const field of needed) {
      if (!have.has(field)) {
        ctx.addIssue({ code: 'custom', path: ['evidence'], message: `missing evidence for "${field}"` });
      }
    }
  });
export type Subsidy = z.infer<typeof subsidySchema>;
```

- [ ] **Step 4: 確認 schema 測試通過**

Run: `npx vitest run tests/schema.test.ts`
Expected: PASS（10 tests）。若 zod 的 `z.string().url()` 或 `superRefine` 在安裝的版本顯示棄用警告但仍能運作，可接受；若報錯，依 zod 文件改用 `z.url()` / `.check()`，並讓測試維持通過。

- [ ] **Step 5: 寫失敗的 validateDir 測試**

`tests/validate.test.ts`:
```ts
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateDir } from '../src/lib/validate';
import { makeSubsidy } from './helpers';

function dirWith(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

describe('validateDir', () => {
  it('returns no failures for a missing directory', () => {
    expect(validateDir('/nonexistent/nowgist')).toEqual([]);
  });

  it('passes valid files', () => {
    const dir = dirWith({ 'sample-rent.json': JSON.stringify(makeSubsidy()) });
    expect(validateDir(dir)).toEqual([]);
  });

  it('reports invalid JSON', () => {
    const dir = dirWith({ 'broken.json': '{ not json' });
    const [f] = validateDir(dir);
    expect(f.file).toBe('broken.json');
    expect(f.errors[0]).toContain('invalid JSON');
  });

  it('reports schema errors with the field path', () => {
    const dir = dirWith({ 'sample-rent.json': JSON.stringify(makeSubsidy({ sourceUrl: 'not-a-url' })) });
    const [f] = validateDir(dir);
    expect(f.errors.join()).toContain('sourceUrl');
  });

  it('requires the id to match the filename', () => {
    const dir = dirWith({ 'other-name.json': JSON.stringify(makeSubsidy()) });
    const [f] = validateDir(dir);
    expect(f.errors[0]).toContain('must match filename');
  });

  it('ignores non-json files', () => {
    const dir = dirWith({ '.gitkeep': '' });
    expect(validateDir(dir)).toEqual([]);
  });
});
```

- [ ] **Step 6: 確認失敗，再實作**

Run: `npx vitest run tests/validate.test.ts`
Expected: FAIL，找不到 `../src/lib/validate`。

`src/lib/validate.ts`:
```ts
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { subsidySchema } from './schema';

export interface Failure {
  file: string;
  errors: string[];
}

export function validateDir(dir: string): Failure[] {
  if (!existsSync(dir)) return [];
  const failures: Failure[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (e) {
      failures.push({ file, errors: [`invalid JSON: ${(e as Error).message}`] });
      continue;
    }
    const result = subsidySchema.safeParse(raw);
    if (!result.success) {
      failures.push({
        file,
        errors: result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
      });
      continue;
    }
    if (`${result.data.id}.json` !== file) {
      failures.push({ file, errors: [`id "${result.data.id}" must match filename`] });
    }
  }
  return failures;
}
```

`scripts/validate-data.ts`:
```ts
import { validateDir } from '../src/lib/validate';

const dir = process.env.DATA_DIR ?? 'data/subsidies';
const failures = validateDir(dir);

if (failures.length === 0) {
  console.log(`✓ ${dir}: all data files valid`);
} else {
  for (const f of failures) {
    console.error(`✗ ${dir}/${f.file}`);
    for (const e of f.errors) console.error(`    ${e}`);
  }
  process.exit(1);
}
```

- [ ] **Step 7: 測試與腳本都通過**

Run: `npx vitest run`
Expected: PASS（schema 10 + validate 6 + probe 4 = 20 tests）。

Run: `npm run validate`
Expected: `✓ data/subsidies: all data files valid`

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: subsidy schema with evidence rules and data validation" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 4: 日期判斷（截止與過時）

**Files:**
- Create: `src/lib/dates.ts`, `tests/dates.test.ts`

**Interfaces:**
- Produces: `STALE_AFTER_DAYS = 90`；`daysBetween(from: string, to: string): number`；`isExpired(deadline: string | null, today: string): boolean`；`isStale(lastVerified: string, today: string, limit?: number): boolean`；`today(): string`（Asia/Taipei 的 `YYYY-MM-DD`，環境變數 `NOWGIST_TODAY` 可覆寫）。

- [ ] **Step 1: 寫失敗的測試**

`tests/dates.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { daysBetween, isExpired, isStale, STALE_AFTER_DAYS } from '../src/lib/dates';

describe('daysBetween', () => {
  it('counts whole days', () => {
    expect(daysBetween('2026-12-01', '2026-12-01')).toBe(0);
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(30);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
  });
});

describe('isExpired', () => {
  it('is never expired without a deadline', () => {
    expect(isExpired(null, '2030-01-01')).toBe(false);
  });
  it('is still open on the deadline day', () => {
    expect(isExpired('2026-12-31', '2026-12-31')).toBe(false);
  });
  it('is expired the day after the deadline', () => {
    expect(isExpired('2026-12-31', '2027-01-01')).toBe(true);
  });
});

describe('isStale', () => {
  it('uses a 90 day limit by default', () => {
    expect(STALE_AFTER_DAYS).toBe(90);
  });
  it('is fresh at exactly 90 days', () => {
    expect(isStale('2026-01-01', '2026-04-01')).toBe(false); // 90 days
  });
  it('is stale at 91 days', () => {
    expect(isStale('2026-01-01', '2026-04-02')).toBe(true);
  });
});
```

- [ ] **Step 2: 確認失敗**

Run: `npx vitest run tests/dates.test.ts`
Expected: FAIL，找不到 `../src/lib/dates`。

- [ ] **Step 3: 實作**

`src/lib/dates.ts`:
```ts
export const STALE_AFTER_DAYS = 90;

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isExpired(deadline: string | null, todayStr: string): boolean {
  return deadline !== null && deadline < todayStr;
}

export function isStale(lastVerified: string, todayStr: string, limit = STALE_AFTER_DAYS): boolean {
  return daysBetween(lastVerified, todayStr) > limit;
}

export function today(): string {
  const override = process.env.NOWGIST_TODAY;
  if (override) return override;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
}
```

- [ ] **Step 4: 確認通過**

Run: `npx vitest run tests/dates.test.ts`
Expected: PASS（7 tests）。

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: expiry and staleness date helpers" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 5: 資格檢查引擎

這是最容易算錯的地方，所以測試最多，並涵蓋邊界值。

**Files:**
- Create: `src/lib/eligibility.ts`, `src/lib/profile.ts`, `tests/eligibility.test.ts`, `tests/profile.test.ts`

**Interfaces:**
- Consumes: `Eligibility`、`County`、`Status`、`IncomeBand`、`COUNTIES`、`STATUSES`、`INCOME_BANDS`（Task 3）
- Produces:
  - `interface Profile { age: number | null; county: County | null; status: Status | null; childCount: number | null; isRenting: boolean | null; incomeBand: IncomeBand | null }`
  - `type Verdict = 'likely' | 'verify' | 'no'`
  - `evaluate(e: Eligibility, p: Profile): { verdict: Verdict; reasons: string[] }`
  - `buildProfile(fields: Record<string, string>): Profile`

- [ ] **Step 1: 寫失敗的 evaluate 測試**

`tests/eligibility.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { evaluate, type Profile } from '../src/lib/eligibility';
import { eligibilitySchema } from '../src/lib/schema';

const everyoneUnknown: Profile = {
  age: null, county: null, status: null, childCount: null, isRenting: null, incomeBand: null,
};
const person = (over: Partial<Profile> = {}): Profile => ({
  age: 30, county: '臺北市', status: 'worker', childCount: 0, isRenting: false, incomeBand: 'general',
  ...over,
});
const rule = (r: Record<string, unknown>) => eligibilitySchema.parse(r);

describe('evaluate: no criteria', () => {
  it('is likely for everyone when nothing is required', () => {
    expect(evaluate(rule({}), person()).verdict).toBe('likely');
    expect(evaluate(rule({}), everyoneUnknown).verdict).toBe('likely');
  });
});

describe('evaluate: age boundaries', () => {
  const senior = rule({ minAge: 65 });
  it('rejects 64, accepts 65', () => {
    expect(evaluate(senior, person({ age: 64 })).verdict).toBe('no');
    expect(evaluate(senior, person({ age: 65 })).verdict).toBe('likely');
  });
  const youth = rule({ maxAge: 18 });
  it('accepts 18, rejects 19', () => {
    expect(evaluate(youth, person({ age: 18 })).verdict).toBe('likely');
    expect(evaluate(youth, person({ age: 19 })).verdict).toBe('no');
  });
  it('asks for the age when it is unknown', () => {
    const r = evaluate(senior, person({ age: null }));
    expect(r.verdict).toBe('verify');
    expect(r.reasons.join()).toContain('年齡');
  });
});

describe('evaluate: county', () => {
  const taipei = rule({ counties: ['臺北市', '新北市'] });
  it('accepts listed counties and rejects others', () => {
    expect(evaluate(taipei, person({ county: '新北市' })).verdict).toBe('likely');
    expect(evaluate(taipei, person({ county: '高雄市' })).verdict).toBe('no');
  });
  it('treats an unknown county as verify', () => {
    expect(evaluate(taipei, person({ county: null })).verdict).toBe('verify');
  });
});

describe('evaluate: status, children, renting, income', () => {
  it('checks status', () => {
    const r = rule({ statuses: ['student'] });
    expect(evaluate(r, person({ status: 'student' })).verdict).toBe('likely');
    expect(evaluate(r, person({ status: 'worker' })).verdict).toBe('no');
  });
  it('requires at least one child', () => {
    const r = rule({ requiresChildren: true });
    expect(evaluate(r, person({ childCount: 0 })).verdict).toBe('no');
    expect(evaluate(r, person({ childCount: 1 })).verdict).toBe('likely');
    expect(evaluate(r, person({ childCount: null })).verdict).toBe('verify');
  });
  it('requires renting', () => {
    const r = rule({ requiresRenting: true });
    expect(evaluate(r, person({ isRenting: false })).verdict).toBe('no');
    expect(evaluate(r, person({ isRenting: true })).verdict).toBe('likely');
    expect(evaluate(r, person({ isRenting: null })).verdict).toBe('verify');
  });
  it('checks income band', () => {
    const r = rule({ incomeBands: ['low', 'midlow'] });
    expect(evaluate(r, person({ incomeBand: 'midlow' })).verdict).toBe('likely');
    expect(evaluate(r, person({ incomeBand: 'general' })).verdict).toBe('no');
  });
});

describe('evaluate: precedence and manual checks', () => {
  it('a definite failure beats an unknown answer', () => {
    const r = rule({ minAge: 65, counties: ['臺北市'] });
    const out = evaluate(r, person({ age: 40, county: null }));
    expect(out.verdict).toBe('no');
    expect(out.reasons.join()).toContain('65');
  });
  it('manual checks turn a pass into verify and are listed', () => {
    const r = rule({ minAge: 20, manualChecks: ['需無自有住宅'] });
    const out = evaluate(r, person({ age: 30 }));
    expect(out.verdict).toBe('verify');
    expect(out.reasons).toContain('需無自有住宅');
  });
  it('lists every unanswered question', () => {
    const r = rule({ minAge: 20, counties: ['臺北市'] });
    const out = evaluate(r, everyoneUnknown);
    expect(out.verdict).toBe('verify');
    expect(out.reasons).toHaveLength(2);
  });
});
```

- [ ] **Step 2: 確認失敗，再實作**

Run: `npx vitest run tests/eligibility.test.ts`
Expected: FAIL，找不到 `../src/lib/eligibility`。

`src/lib/eligibility.ts`:
```ts
import type { County, Eligibility, IncomeBand, Status } from './schema';

export interface Profile {
  age: number | null;
  county: County | null;
  status: Status | null;
  childCount: number | null;
  isRenting: boolean | null;
  incomeBand: IncomeBand | null;
}

export type Verdict = 'likely' | 'verify' | 'no';

export interface Result {
  verdict: Verdict;
  reasons: string[];
}

export function evaluate(e: Eligibility, p: Profile): Result {
  const fails: string[] = [];
  const unknown: string[] = [];

  const check = (known: boolean, ok: boolean, failMsg: string, unknownMsg: string) => {
    if (!known) unknown.push(unknownMsg);
    else if (!ok) fails.push(failMsg);
  };

  if (e.minAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) >= e.minAge, `年齡需滿 ${e.minAge} 歲`, `請提供年齡（需滿 ${e.minAge} 歲）`);
  }
  if (e.maxAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) <= e.maxAge, `年齡需在 ${e.maxAge} 歲以下`, `請提供年齡（需在 ${e.maxAge} 歲以下）`);
  }
  if (e.counties && e.counties.length > 0) {
    const list = e.counties.join('、');
    check(p.county !== null, p.county !== null && e.counties.includes(p.county), `限 ${list} 居民`, `請選擇戶籍縣市（限 ${list}）`);
  }
  if (e.statuses && e.statuses.length > 0) {
    check(p.status !== null, p.status !== null && e.statuses.includes(p.status), '身分類別不符', '請選擇身分類別');
  }
  if (e.requiresChildren) {
    check(p.childCount !== null, (p.childCount ?? 0) >= 1, '需有子女', '請提供子女人數');
  }
  if (e.requiresRenting) {
    check(p.isRenting !== null, p.isRenting === true, '需為租屋者', '請說明是否租屋');
  }
  if (e.incomeBands && e.incomeBands.length > 0) {
    check(p.incomeBand !== null, p.incomeBand !== null && e.incomeBands.includes(p.incomeBand), '所得級距不符', '請選擇所得級距');
  }

  if (fails.length > 0) return { verdict: 'no', reasons: fails };
  const reasons = [...unknown, ...e.manualChecks];
  return { verdict: reasons.length > 0 ? 'verify' : 'likely', reasons };
}
```

- [ ] **Step 3: evaluate 測試通過**

Run: `npx vitest run tests/eligibility.test.ts`
Expected: PASS（14 tests）。

- [ ] **Step 4: 寫失敗的 buildProfile 測試**

`tests/profile.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import { buildProfile } from '../src/lib/profile';

describe('buildProfile', () => {
  it('turns an empty form into all nulls', () => {
    expect(buildProfile({})).toEqual({
      age: null, county: null, status: null, childCount: null, isRenting: null, incomeBand: null,
    });
  });
  it('parses valid answers', () => {
    const p = buildProfile({
      age: '30', county: '臺北市', status: 'student', childCount: '2', isRenting: 'yes', incomeBand: 'low',
    });
    expect(p).toEqual({
      age: 30, county: '臺北市', status: 'student', childCount: 2, isRenting: true, incomeBand: 'low',
    });
  });
  it('maps isRenting no to false and blank to null', () => {
    expect(buildProfile({ isRenting: 'no' }).isRenting).toBe(false);
    expect(buildProfile({ isRenting: '' }).isRenting).toBeNull();
  });
  it('rejects invalid ages', () => {
    for (const bad of ['-5', 'abc', '3.5', '', '200']) {
      expect(buildProfile({ age: bad }).age).toBeNull();
    }
  });
  it('rejects values outside the allowed lists', () => {
    const p = buildProfile({ county: '火星市', status: 'wizard', incomeBand: 'rich' });
    expect(p.county).toBeNull();
    expect(p.status).toBeNull();
    expect(p.incomeBand).toBeNull();
  });
});
```

- [ ] **Step 5: 確認失敗，再實作**

Run: `npx vitest run tests/profile.test.ts`
Expected: FAIL，找不到 `../src/lib/profile`。

`src/lib/profile.ts`:
```ts
import type { Profile } from './eligibility';
import { COUNTIES, INCOME_BANDS, STATUSES } from './schema';

function wholeNumber(v: string | undefined, max: number): number | null {
  if (v === undefined || v.trim() === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
}

function oneOf<T extends string>(v: string | undefined, allowed: readonly T[]): T | null {
  return v !== undefined && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

export function buildProfile(f: Record<string, string>): Profile {
  return {
    age: wholeNumber(f.age, 120),
    county: oneOf(f.county, COUNTIES),
    status: oneOf(f.status, STATUSES),
    childCount: wholeNumber(f.childCount, 30),
    isRenting: f.isRenting === 'yes' ? true : f.isRenting === 'no' ? false : null,
    incomeBand: oneOf(f.incomeBand, INCOME_BANDS),
  };
}
```

- [ ] **Step 6: 全部通過並 commit**

Run: `npx vitest run`
Expected: PASS（全部）。

```bash
git add -A
git commit -m "feat: eligibility engine with three-way verdicts and profile parsing" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 6: 資料載入、版型與補助頁面

**Files:**
- Create: `src/lib/labels.ts`, `src/lib/load.ts`, `src/layouts/Base.astro`, `src/pages/zh-tw/index.astro`, `src/pages/zh-tw/subsidies/[slug].astro`, `public/favicon.svg`, `tests/load.test.ts`, `tests/fixtures/site/sample-rent.json`, `tests/fixtures/site/sample-senior.json`
- Modify: `src/pages/index.astro`（Task 8 才會正式改寫，這裡先不動）

**Interfaces:**
- Consumes: `subsidySchema`、`Subsidy`（Task 3）；`isExpired`、`isStale`、`today`、`daysBetween`（Task 4）
- Produces: `interface SubsidyView extends Subsidy { expired: boolean; stale: boolean }`；`loadSubsidies(dir?: string, now?: string): SubsidyView[]`（排除 `needs-review`、資料無效時丟錯讓建置失敗）；`CATEGORY_LABELS`、`STATUS_LABELS`、`INCOME_LABELS`；`Base.astro` 的 props `{ title: string; description?: string; lang?: string }`。

- [ ] **Step 1: 寫失敗的 loadSubsidies 測試**

`tests/load.test.ts`:
```ts
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadSubsidies } from '../src/lib/load';
import { makeSubsidy } from './helpers';

function dirWith(items: Record<string, unknown>[]) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-load-'));
  for (const item of items) writeFileSync(join(dir, `${item.id}.json`), JSON.stringify(item));
  return dir;
}

describe('loadSubsidies', () => {
  it('returns an empty list for a missing directory', () => {
    expect(loadSubsidies('/nonexistent/nowgist', '2026-12-09')).toEqual([]);
  });

  it('hides needs-review entries', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-one' }),
      makeSubsidy({ id: 'b-two', status: 'needs-review', evidence: [] }),
    ]);
    expect(loadSubsidies(dir, '2026-12-09').map((s) => s.id)).toEqual(['a-one']);
  });

  it('marks expired by deadline or by status', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-open', deadline: '2026-12-31' }),
      makeSubsidy({ id: 'b-past', deadline: '2026-12-01' }),
      makeSubsidy({ id: 'c-flag', deadline: null, status: 'expired', evidence: makeSubsidy().evidence }),
    ]);
    const byId = Object.fromEntries(loadSubsidies(dir, '2026-12-09').map((s) => [s.id, s.expired]));
    expect(byId).toEqual({ 'a-open': false, 'b-past': true, 'c-flag': true });
  });

  it('marks stale entries after 90 days', () => {
    const dir = dirWith([
      makeSubsidy({ id: 'a-fresh', lastVerified: '2026-12-01' }),
      makeSubsidy({ id: 'b-old', lastVerified: '2026-06-01' }),
    ]);
    const byId = Object.fromEntries(loadSubsidies(dir, '2026-12-09').map((s) => [s.id, s.stale]));
    expect(byId).toEqual({ 'a-fresh': false, 'b-old': true });
  });

  it('throws on an invalid file so the build fails', () => {
    const dir = dirWith([makeSubsidy({ id: 'a-bad', sourceUrl: 'nope' })]);
    expect(() => loadSubsidies(dir, '2026-12-09')).toThrow();
  });
});
```

- [ ] **Step 2: 確認失敗，再實作**

Run: `npx vitest run tests/load.test.ts`
Expected: FAIL，找不到 `../src/lib/load`。

`src/lib/load.ts`:
```ts
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isExpired, isStale, today } from './dates';
import { subsidySchema, type Subsidy } from './schema';

export interface SubsidyView extends Subsidy {
  expired: boolean;
  stale: boolean;
}

export function loadSubsidies(
  dir: string = process.env.DATA_DIR ?? 'data/subsidies',
  now: string = today(),
): SubsidyView[] {
  if (!existsSync(dir)) return [];
  const views: SubsidyView[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const s = subsidySchema.parse(raw); // 無效就丟錯，建置失敗
    if (s.status === 'needs-review') continue;
    views.push({
      ...s,
      expired: s.status === 'expired' || isExpired(s.deadline, now),
      stale: isStale(s.lastVerified, now),
    });
  }
  return views;
}
```

`src/lib/labels.ts`:
```ts
import type { Category, IncomeBand, Status } from './schema';

export const CATEGORY_LABELS: Record<Category, string> = {
  housing: '住宅與租屋',
  family: '家庭與育兒',
  education: '教育與就學',
  employment: '就業與創業',
  senior: '長者照顧',
  other: '其他',
};

export const STATUS_LABELS: Record<Status, string> = {
  student: '學生',
  worker: '上班族',
  jobseeker: '待業中',
  retiree: '退休',
  other: '其他',
};

export const INCOME_LABELS: Record<IncomeBand, string> = {
  low: '低收入戶',
  midlow: '中低收入戶',
  general: '一般戶',
};
```

Run: `npx vitest run tests/load.test.ts`
Expected: PASS（5 tests）。

- [ ] **Step 3: 建立測試用範例資料（僅供 fixtures，絕不放進 data/）**

`tests/fixtures/site/sample-rent.json`:
```json
{
  "id": "sample-rent",
  "name": "【範例】租屋補助",
  "agency": "範例機關",
  "category": "housing",
  "sourceUrl": "https://example.com/sample-rent",
  "summary": "這是測試用的範例資料，不是真實補助。",
  "amount": "每月最高 3,000 元",
  "deadline": "2099-12-31",
  "howToApply": "至範例機關網站線上申請。",
  "eligibility": {
    "minAge": 20,
    "counties": ["臺北市", "新北市"],
    "requiresRenting": true,
    "manualChecks": ["需無自有住宅"]
  },
  "lastVerified": "2026-12-01",
  "status": "active",
  "evidence": [
    { "field": "amount", "quote": "每月最高補助三千元" },
    { "field": "deadline", "quote": "受理至二零九九年十二月三十一日" },
    { "field": "minAge", "quote": "年滿二十歲" },
    { "field": "counties", "quote": "設籍臺北市或新北市" },
    { "field": "requiresRenting", "quote": "於本市租屋" }
  ]
}
```

`tests/fixtures/site/sample-senior.json`:
```json
{
  "id": "sample-senior",
  "name": "【範例】長者交通補助",
  "agency": "範例機關",
  "category": "senior",
  "sourceUrl": "https://example.com/sample-senior",
  "summary": "這是測試用的範例資料，不是真實補助。",
  "amount": "每年 1,200 點",
  "deadline": null,
  "howToApply": "持身分證至範例機關櫃檯申請。",
  "eligibility": { "minAge": 65, "manualChecks": [] },
  "lastVerified": "2026-01-01",
  "status": "active",
  "evidence": [
    { "field": "amount", "quote": "每年發給一千二百點" },
    { "field": "minAge", "quote": "年滿六十五歲" }
  ]
}
```

Run: `DATA_DIR=tests/fixtures/site npm run validate`
Expected: `✓ tests/fixtures/site: all data files valid`

- [ ] **Step 4: 建立版型**

`public/favicon.svg`:
```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#1b4965"/><text x="16" y="23" font-size="20" font-family="sans-serif" font-weight="700" text-anchor="middle" fill="#fff">N</text></svg>
```

`src/layouts/Base.astro`:
```astro
---
interface Props {
  title: string;
  description?: string;
  lang?: string;
}
const {
  title,
  description = 'NowGist — the gist of what you need to know, now.',
  lang = 'en',
} = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site);
---
<!doctype html>
<html lang={lang}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="icon" href="/favicon.svg" />
    <link rel="canonical" href={canonical} />
  </head>
  <body>
    <header class="site-header">
      <a class="brand" href="/">NowGist</a>
      <nav>
        <a href="/zh-tw/">補助 Subsidies (繁中)</a>
        <a href="/about/">About</a>
        <a href="/privacy/">Privacy</a>
      </nav>
    </header>
    <main>
      <slot />
    </main>
    <footer class="site-footer">
      <p>NowGist is an independent site, not a government website. 本站為民間整理，非政府網站；資料以各主管機關公告與審核為準。</p>
    </footer>
  </body>
</html>

<style is:global>
  body { font-family: system-ui, -apple-system, "Noto Sans TC", sans-serif; line-height: 1.7; margin: 0; color: #1d2733; }
  main { max-width: 46rem; margin: 0 auto; padding: 1.5rem 1rem 3rem; }
  .site-header { display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; align-items: center; padding: 0.8rem 1rem; background: #1b4965; }
  .site-header a { color: #fff; text-decoration: none; margin-right: 1rem; }
  .site-header .brand { font-weight: 700; font-size: 1.2rem; margin-right: 0; }
  .site-footer { max-width: 46rem; margin: 0 auto; padding: 1rem; font-size: 0.85rem; color: #55606e; border-top: 1px solid #dde3ea; }
  .notice { background: #fff6e0; border-left: 4px solid #e0a800; padding: 0.6rem 0.9rem; }
  .badge { display: inline-block; background: #b00020; color: #fff; border-radius: 4px; padding: 0 0.5rem; font-size: 0.85rem; }
  blockquote { margin: 0.4rem 0; padding-left: 0.8rem; border-left: 3px solid #c7d0da; color: #44505e; }
  a { color: #1b4965; }
</style>
```

- [ ] **Step 5: 補助列表頁與詳細頁**

`src/pages/zh-tw/index.astro`:
```astro
---
import Base from '../../layouts/Base.astro';
import { daysBetween, today } from '../../lib/dates';
import { CATEGORY_LABELS } from '../../lib/labels';
import { loadSubsidies } from '../../lib/load';

const all = loadSubsidies();
const now = today();
const closingSoon = all.filter(
  (s) => !s.expired && s.deadline !== null && daysBetween(now, s.deadline) <= 30,
);
const groups = Object.entries(CATEGORY_LABELS)
  .map(([key, label]) => ({ key, label, items: all.filter((s) => s.category === key) }))
  .filter((g) => g.items.length > 0);
---
<Base
  title="台灣補助與福利查詢 | NowGist"
  description="整理台灣政府補助與福利的金額、資格與截止日，並提供資格檢查工具。"
  lang="zh-Hant-TW"
>
  <h1>台灣補助與福利</h1>
  <p>整理官方公開資訊，附上原文依據與核對日期。<a href="/zh-tw/check/">→ 資格檢查：我可能符合哪些補助？</a></p>

  {all.length === 0 && <p>資料整理中，敬請期待。</p>}

  {closingSoon.length > 0 && (
    <section>
      <h2>即將截止（30 天內）</h2>
      <ul>
        {closingSoon.map((s) => (
          <li><a href={`/zh-tw/subsidies/${s.id}/`}>{s.name}</a>（截止 {s.deadline}）</li>
        ))}
      </ul>
    </section>
  )}

  {groups.map((g) => (
    <section>
      <h2>{g.label}</h2>
      <ul>
        {g.items.map((s) => (
          <li>
            <a href={`/zh-tw/subsidies/${s.id}/`}>{s.name}</a>
            {s.expired && <span class="badge">已截止</span>}
          </li>
        ))}
      </ul>
    </section>
  ))}
</Base>
```

`src/pages/zh-tw/subsidies/[slug].astro`:
```astro
---
import Base from '../../../layouts/Base.astro';
import { CATEGORY_LABELS } from '../../../lib/labels';
import { loadSubsidies } from '../../../lib/load';

export function getStaticPaths() {
  return loadSubsidies().map((s) => ({ params: { slug: s.id }, props: { s } }));
}

const { s } = Astro.props;
const reportUrl = `https://github.com/tmwf1475/nowgist/issues/new?title=${encodeURIComponent('資料更正：' + s.name)}`;
const FIELD_LABELS: Record<string, string> = {
  amount: '金額', deadline: '截止日', minAge: '最低年齡', maxAge: '最高年齡', counties: '適用縣市',
  statuses: '身分', requiresChildren: '子女條件', requiresRenting: '租屋條件', incomeBands: '所得級距',
};
---
<Base title={`${s.name} | NowGist`} description={s.summary} lang="zh-Hant-TW">
  <p><a href="/zh-tw/">← 所有補助</a></p>
  <h1>{s.name} {s.expired && <span class="badge">已截止</span>}</h1>
  <p>{CATEGORY_LABELS[s.category]}｜主管機關：{s.agency}</p>

  {s.stale && (
    <p class="notice">資料最後核對於 {s.lastVerified}，距今已超過 90 天，內容可能已過時，請以官方公告為準。</p>
  )}

  <p>{s.summary}</p>
  <h2>金額</h2>
  <p>{s.amount}</p>
  <h2>截止日</h2>
  <p>{s.deadline ?? '無固定截止日（請依官方公告）'}</p>
  <h2>如何申請</h2>
  <p>{s.howToApply}</p>

  <h2>原文依據</h2>
  {s.evidence.map((e) => (
    <blockquote><strong>{FIELD_LABELS[e.field] ?? e.field}：</strong>{e.quote}</blockquote>
  ))}

  <p>
    官方來源：<a href={s.sourceUrl} rel="nofollow noopener">{s.sourceUrl}</a><br />
    最後核對日期：{s.lastVerified}
  </p>
  <p class="notice">本頁為民間整理，實際資格與金額以主管機關審核為準。</p>
  <p><a href={reportUrl}>回報資料錯誤</a></p>
</Base>
```

- [ ] **Step 6: 用範例資料建置並檢查**

Run: `npm run build:fixtures`
Expected: 成功，產生 `dist-fixtures/zh-tw/index.html`、`dist-fixtures/zh-tw/subsidies/sample-rent/index.html`、`dist-fixtures/zh-tw/subsidies/sample-senior/index.html`。

Run: `grep -c "已過時\|超過 90 天" dist-fixtures/zh-tw/subsidies/sample-senior/index.html`
Expected: `1` 以上（`sample-senior` 的核對日期是 2026-01-01，已超過 90 天；若今天日期使其不再過時，改用 `NOWGIST_TODAY=2027-01-01` 重新建置）。

Run: `npm run build`
Expected: 成功（`data/subsidies` 目前沒有內容，列表頁顯示「資料整理中」，不會產生詳細頁）。

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: data loader, base layout, and zh-tw subsidy pages" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 7: 資格檢查頁面

**Files:**
- Create: `src/pages/zh-tw/check.astro`

**Interfaces:**
- Consumes: `loadSubsidies`、`evaluate`、`buildProfile`、`Verdict`、`COUNTIES`、`STATUS_LABELS`、`INCOME_LABELS`

資格邏輯已在 Task 5 測過；這個 Task 只做表單與顯示，驗證方式是建置與煙霧測試（Task 9）加手動檢查。結果用 `textContent` 建立，不用 `innerHTML`，避免資料內容被當成 HTML 執行。

- [ ] **Step 1: 建立頁面**

`src/pages/zh-tw/check.astro`:
```astro
---
import Base from '../../layouts/Base.astro';
import { INCOME_LABELS, STATUS_LABELS } from '../../lib/labels';
import { loadSubsidies } from '../../lib/load';
import { COUNTIES } from '../../lib/schema';

const items = loadSubsidies()
  .filter((s) => !s.expired)
  .map((s) => ({
    id: s.id, name: s.name, agency: s.agency, amount: s.amount,
    deadline: s.deadline, eligibility: s.eligibility,
  }));
const payload = JSON.stringify(items).replace(/</g, '\\u003c');
---
<Base title="補助資格檢查 | NowGist" description="回答幾個問題，看看你可能符合哪些補助。答案只在你的瀏覽器中處理，不會上傳。" lang="zh-Hant-TW">
  <h1>補助資格檢查</h1>
  <p>回答下列問題，不確定的可以留白。<strong>你的答案只在這個瀏覽器中運算，不會上傳或儲存。</strong></p>

  <form id="check-form">
    <p><label>年齡 <input name="age" type="number" min="0" max="120" inputmode="numeric" /></label></p>
    <p><label>戶籍縣市
      <select name="county">
        <option value="">（不確定／不填）</option>
        {COUNTIES.map((c) => <option value={c}>{c}</option>)}
      </select></label></p>
    <p><label>身分
      <select name="status">
        <option value="">（不確定／不填）</option>
        {Object.entries(STATUS_LABELS).map(([v, l]) => <option value={v}>{l}</option>)}
      </select></label></p>
    <p><label>子女人數 <input name="childCount" type="number" min="0" max="30" inputmode="numeric" /></label></p>
    <p><label>是否租屋
      <select name="isRenting">
        <option value="">（不確定／不填）</option>
        <option value="yes">是</option>
        <option value="no">否</option>
      </select></label></p>
    <p><label>所得級距
      <select name="incomeBand">
        <option value="">（不確定／不填）</option>
        {Object.entries(INCOME_LABELS).map(([v, l]) => <option value={v}>{l}</option>)}
      </select></label></p>
    <p><button type="submit">查看結果</button></p>
  </form>

  <div id="results" aria-live="polite"></div>
  <p class="notice">結果僅供參考，實際資格與金額以主管機關審核為準。</p>

  {items.length === 0 && <p>目前尚無可檢查的補助資料。</p>}

  <script is:inline type="application/json" id="subsidy-data" set:html={payload}></script>
</Base>

<script>
  import { evaluate, type Verdict } from '../../lib/eligibility';
  import type { Eligibility } from '../../lib/schema';
  import { buildProfile } from '../../lib/profile';

  interface Item {
    id: string; name: string; agency: string; amount: string;
    deadline: string | null; eligibility: Eligibility;
  }
  type Row = { item: Item; reasons: string[] };

  const items: Item[] = JSON.parse(document.getElementById('subsidy-data')?.textContent ?? '[]');
  const form = document.getElementById('check-form') as HTMLFormElement;
  const out = document.getElementById('results') as HTMLElement;

  const TITLES: Record<Verdict, string> = {
    likely: '可能符合',
    verify: '需要再確認',
    no: '不符合',
  };

  function el(tag: string, text?: string): HTMLElement {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function renderGroup(verdict: Verdict, rows: Row[]): HTMLElement {
    const section = verdict === 'no' ? el('details') : el('section');
    const heading = verdict === 'no' ? el('summary', `${TITLES[verdict]}（${rows.length}）`) : el('h2', `${TITLES[verdict]}（${rows.length}）`);
    section.appendChild(heading);
    if (rows.length === 0) section.appendChild(el('p', '無'));
    const list = el('ul');
    for (const { item, reasons } of rows) {
      const li = el('li');
      const a = el('a', item.name) as HTMLAnchorElement;
      a.href = `/zh-tw/subsidies/${item.id}/`;
      li.appendChild(a);
      li.appendChild(el('span', `｜${item.agency}｜${item.amount}｜截止：${item.deadline ?? '無固定截止日'}`));
      if (reasons.length > 0) {
        const ul = el('ul');
        for (const r of reasons) ul.appendChild(el('li', r));
        li.appendChild(ul);
      }
      list.appendChild(li);
    }
    section.appendChild(list);
    return section;
  }

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const fields: Record<string, string> = {};
    new FormData(form).forEach((v, k) => { if (typeof v === 'string') fields[k] = v; });
    const profile = buildProfile(fields);

    const groups: Record<Verdict, Row[]> = { likely: [], verify: [], no: [] };
    for (const item of items) {
      const r = evaluate(item.eligibility, profile);
      groups[r.verdict].push({ item, reasons: r.reasons });
    }
    out.replaceChildren(
      renderGroup('likely', groups.likely),
      renderGroup('verify', groups.verify),
      renderGroup('no', groups.no),
    );
  });
</script>
```

- [ ] **Step 2: 建置並檢查資料有被嵌入**

Run: `npm run build:fixtures`
Expected: 成功。

Run: `grep -o 'id="subsidy-data"' dist-fixtures/zh-tw/check/index.html && grep -c 'sample-rent' dist-fixtures/zh-tw/check/index.html`
Expected: 印出 `id="subsidy-data"`，後一個指令輸出 1 以上。

- [ ] **Step 3: 手動檢查（需要瀏覽器）**

Run: `DATA_DIR=tests/fixtures/site npm run dev`，開 `http://localhost:4321/zh-tw/check/`。

驗收：
1. 年齡填 30、戶籍選「臺北市」、租屋選「是」→ 「【範例】租屋補助」出現在「需要再確認」（因為有人工確認項「需無自有住宅」），「【範例】長者交通補助」在「不符合」。
2. 年齡填 70、其他留白 → 長者交通補助出現在「可能符合」。
3. 全部留白按送出 → 兩項都在「需要再確認」，並列出尚未回答的問題。
4. 瀏覽器開發者工具的 Network 分頁在按下送出時**沒有任何對外請求**。

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: client-side eligibility check page" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 8: 首頁與必要的靜態頁面

**Files:**
- Modify: `src/pages/index.astro`
- Create: `src/pages/about.astro`, `src/pages/privacy.astro`, `public/robots.txt`

- [ ] **Step 1: 首頁**

覆寫 `src/pages/index.astro`:
```astro
---
import Base from '../layouts/Base.astro';
---
<Base title="NowGist — the gist of what you need to know, now">
  <h1>NowGist</h1>
  <p>Short, sourced summaries of what matters right now. We start with one section and add more as each one earns your trust.</p>
  <h2>Sections</h2>
  <ul>
    <li><a href="/zh-tw/">台灣補助與福利 (Taiwan subsidies &amp; welfare, in Traditional Chinese)</a> — amounts, eligibility and deadlines from official sources, plus an eligibility checker that runs entirely in your browser.</li>
  </ul>
  <h2>How we work</h2>
  <p>Every figure links back to the official source and shows the date we last checked it. Drafts are prepared with AI assistance and reviewed by a person before publication. See <a href="/about/">About</a>.</p>
</Base>
```

- [ ] **Step 2: About 與 Privacy（雙語）**

`src/pages/about.astro`:
```astro
---
import Base from '../layouts/Base.astro';
---
<Base title="About | NowGist">
  <h1>About NowGist</h1>
  <p>NowGist is an independent site that summarizes public information. It is not a government website and not legal or financial advice.</p>
  <h2>How content is made</h2>
  <p>Drafts are prepared with AI assistance from official public sources. Each draft is checked against the original text by a person before it is published. Key figures (amounts, dates, eligibility rules) quote the original wording and carry a "last verified" date. Entries not re-verified for 90 days are labeled as possibly out of date.</p>
  <h2>Corrections</h2>
  <p>Found a mistake? Open an issue at <a href="https://github.com/tmwf1475/nowgist/issues">github.com/tmwf1475/nowgist/issues</a>. Corrections are handled first.</p>

  <h1>關於 NowGist</h1>
  <p>NowGist 是整理公開資訊的民間網站，不是政府網站，也不構成法律或財務建議。內容以 AI 協助從官方公開資料起草，經人工對照原文後才發布；關鍵數字附原文依據與最後核對日期，超過 90 天未核對的內容會標示「可能已過時」。發現錯誤請到上方的 GitHub 連結回報，我們會優先處理。</p>
</Base>
```

`src/pages/privacy.astro`:
```astro
---
import Base from '../layouts/Base.astro';
---
<Base title="Privacy | NowGist">
  <h1>Privacy Policy</h1>
  <p>NowGist has no accounts and does not store personal data on its servers.</p>
  <ul>
    <li>The eligibility checker runs entirely in your browser. Your answers are never sent to us or anyone else and are not saved.</li>
    <li>We do not currently run analytics or advertising. If we add advertising in the future (for example Google AdSense), third-party vendors may use cookies to serve ads based on your visits, and this page will be updated before that happens.</li>
    <li>Error reports you submit through GitHub are public and governed by GitHub's policies.</li>
  </ul>

  <h1>隱私權政策</h1>
  <p>NowGist 沒有會員系統，也不在伺服器上儲存個人資料。</p>
  <ul>
    <li>資格檢查完全在你的瀏覽器中執行，答案不會傳送給我們或任何第三方，也不會被儲存。</li>
    <li>目前沒有使用分析工具或廣告。若未來加入廣告（例如 Google AdSense），第三方廠商可能使用 Cookie 依你的瀏覽紀錄投放廣告，我們會在加入前先更新本頁。</li>
    <li>你透過 GitHub 提交的錯誤回報是公開的，並適用 GitHub 的政策。</li>
  </ul>
</Base>
```

`public/robots.txt`:
```
User-agent: *
Allow: /
```

- [ ] **Step 3: 建置確認**

Run: `npm run build`
Expected: 成功，並有 `dist/index.html`、`dist/about/index.html`、`dist/privacy/index.html`。

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: homepage, about, and privacy pages" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 9: 煙霧測試（頁面存在、內部連結有效）

**Files:**
- Create: `src/lib/smoke.ts`, `scripts/smoke.ts`, `tests/smoke.test.ts`

**Interfaces:**
- Consumes: `loadSubsidies`（Task 6）
- Produces: `findBrokenLinks(distDir: string): string[]`；`missingPages(distDir: string, subsidyIds: string[]): string[]`

- [ ] **Step 1: 寫失敗的測試**

`tests/smoke.test.ts`:
```ts
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { findBrokenLinks, missingPages } from '../src/lib/smoke';

function site(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-dist-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

describe('findBrokenLinks', () => {
  it('passes when every internal link resolves', () => {
    const dir = site({
      'index.html': '<a href="/about/">a</a><link href="/favicon.svg"><a href="https://example.com/x">x</a>',
      'about/index.html': '<a href="/#top">home</a><a href="//cdn.example.com/x.js">cdn</a>',
      'favicon.svg': '<svg/>',
    });
    expect(findBrokenLinks(dir)).toEqual([]);
  });

  it('reports links to missing pages and files', () => {
    const dir = site({ 'index.html': '<a href="/nope/">n</a><img src="/missing.png">' });
    expect(findBrokenLinks(dir)).toEqual([
      'index.html -> /nope/',
      'index.html -> /missing.png',
    ]);
  });
});

describe('missingPages', () => {
  const required = ['index.html', 'about/index.html', 'privacy/index.html', 'zh-tw/index.html', 'zh-tw/check/index.html'];
  it('lists absent required pages and subsidy detail pages', () => {
    const dir = site(Object.fromEntries(required.slice(0, 3).map((p) => [p, ''])));
    expect(missingPages(dir, ['sample-rent'])).toEqual([
      'zh-tw/index.html',
      'zh-tw/check/index.html',
      'zh-tw/subsidies/sample-rent/index.html',
    ]);
  });
  it('returns nothing when all pages exist', () => {
    const dir = site(Object.fromEntries([...required, 'zh-tw/subsidies/sample-rent/index.html'].map((p) => [p, ''])));
    expect(missingPages(dir, ['sample-rent'])).toEqual([]);
  });
});
```

- [ ] **Step 2: 確認失敗，再實作**

Run: `npx vitest run tests/smoke.test.ts`
Expected: FAIL，找不到 `../src/lib/smoke`。

`src/lib/smoke.ts`:
```ts
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function listHtml(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listHtml(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

export function findBrokenLinks(distDir: string): string[] {
  const broken: string[] = [];
  for (const file of listHtml(distDir)) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)[^"]*"/g)) {
      const path = m[1];
      if (path.startsWith('//')) continue;
      const target = path.endsWith('/') ? join(distDir, path, 'index.html') : join(distDir, path);
      if (!existsSync(target)) broken.push(`${relative(distDir, file)} -> ${path}`);
    }
  }
  return broken;
}

const REQUIRED = [
  'index.html',
  'about/index.html',
  'privacy/index.html',
  'zh-tw/index.html',
  'zh-tw/check/index.html',
];

export function missingPages(distDir: string, subsidyIds: string[]): string[] {
  const wanted = [...REQUIRED, ...subsidyIds.map((id) => `zh-tw/subsidies/${id}/index.html`)];
  return wanted.filter((p) => !existsSync(join(distDir, p)));
}
```

- [ ] **Step 3: 確認通過**

Run: `npx vitest run tests/smoke.test.ts`
Expected: PASS（4 tests）。

- [ ] **Step 4: 進入點腳本與實跑**

`scripts/smoke.ts`:
```ts
import { loadSubsidies } from '../src/lib/load';
import { findBrokenLinks, missingPages } from '../src/lib/smoke';

const distDir = process.argv[2] ?? 'dist';
const ids = loadSubsidies().map((s) => s.id);

const missing = missingPages(distDir, ids);
const broken = findBrokenLinks(distDir);

for (const p of missing) console.error(`✗ missing page: ${p}`);
for (const b of broken) console.error(`✗ broken link: ${b}`);

if (missing.length > 0 || broken.length > 0) process.exit(1);
console.log(`✓ ${distDir}: ${ids.length} subsidy pages, all required pages present, no broken internal links`);
```

Run: `npm run build && npm run smoke -- dist`
Expected: `✓ dist: 0 subsidy pages, all required pages present, no broken internal links`

Run: `npm run build:fixtures && DATA_DIR=tests/fixtures/site npm run smoke -- dist-fixtures`
Expected: `✓ dist-fixtures: 2 subsidy pages, ...`

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: build smoke test for required pages and internal links" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 10: CI 與分支保護

**Files:**
- Create: `.github/workflows/ci.yml`

- [ ] **Step 1: 建立 workflow**

`.github/workflows/ci.yml`:
```yaml
name: CI

on:
  pull_request:
  push:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version-file: .nvmrc
          cache: npm
      - run: npm ci
      - name: Validate real data
        run: npm run validate
      - name: Validate fixture data
        run: DATA_DIR=tests/fixtures/site npm run validate
      - run: npm test
      - name: Build (real data)
        run: npm run build
      - name: Smoke (real data)
        run: npm run smoke -- dist
      - name: Build (fixtures)
        run: npm run build:fixtures
      - name: Smoke (fixtures)
        run: DATA_DIR=tests/fixtures/site npm run smoke -- dist-fixtures
```

- [ ] **Step 2: 本機先跑一次完整流程**

Run:
```bash
npm run validate && DATA_DIR=tests/fixtures/site npm run validate && npm test && npm run build && npm run smoke -- dist && npm run build:fixtures && DATA_DIR=tests/fixtures/site npm run smoke -- dist-fixtures
```
Expected: 全部成功。

- [ ] **Step 3: 推上去並確認 CI 通過**

```bash
git add -A
git commit -m "ci: validate, test, build, and smoke-test on every PR" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
gh run list --limit 1
```
Expected: 最新一筆 `CI` 狀態為 `completed` / `success`（可能要等一分鐘左右，再執行一次 `gh run list --limit 1`）。若失敗，用 `gh run view --log-failed` 查原因。

- [ ] **Step 4:（需向使用者確認後才執行）要求合併前 CI 必須通過**

這會改變 GitHub repo 設定，執行前先問使用者。

```bash
gh api -X PUT repos/tmwf1475/nowgist/branches/main/protection --input - <<'EOF'
{
  "required_status_checks": { "strict": false, "contexts": ["check"] },
  "enforce_admins": false,
  "required_pull_request_reviews": null,
  "restrictions": null
}
EOF
```
Expected: 回傳 JSON，含 `required_status_checks`。`enforce_admins: false` 讓你（repo 擁有者）仍能直接推送 `main`；agent 開的 PR 則需通過 `check` 才能合併。

---

### Task 11: 抓取、比對與失敗計數

**Files:**
- Create: `src/lib/snapshot.ts`, `scripts/fetch-sources.ts`, `tests/snapshot.test.ts`, `data/state/snapshots.json`, `data/state/failures.json`
- Modify: `sources.json`

**Interfaces:**
- Produces:
  - `extractText(html: string, selector?: string): string`
  - `hashText(text: string): string`
  - `interface Snapshot { id: string; url: string; hash: string; fetchedAt: string }`
  - `diffSnapshots(prev: Record<string, Snapshot>, next: Snapshot[]): { id: string; kind: 'new' | 'changed' | 'unchanged' }[]`
  - `type FailureState = Record<string, { count: number; lastError: string; since: string }>`
  - `recordFailure(state, id, error, date): FailureState`、`recordSuccess(state, id): FailureState`、`idsNeedingAlert(state, threshold?: number): string[]`

- [ ] **Step 1: 寫失敗的測試**

`tests/snapshot.test.ts`:
```ts
import { describe, expect, it } from 'vitest';
import {
  diffSnapshots, extractText, hashText, idsNeedingAlert, recordFailure, recordSuccess,
  type Snapshot,
} from '../src/lib/snapshot';

describe('extractText', () => {
  const html = `<html><body>
    <nav>選單</nav>
    <div id="list"><p>公告一</p>
    <p>公告二</p><script>var x=1</script></div>
    <footer>瀏覽人次 12345</footer></body></html>`;
  it('drops scripts, nav and footer and collapses whitespace', () => {
    expect(extractText(html)).toBe('公告一 公告二');
  });
  it('restricts to a selector when given', () => {
    expect(extractText(html, '#list p:first-child')).toBe('公告一');
  });
  it('returns an empty string when the selector matches nothing', () => {
    expect(extractText(html, '#nope')).toBe('');
  });
});

describe('hashText', () => {
  it('is stable and sensitive to changes', () => {
    expect(hashText('a')).toBe(hashText('a'));
    expect(hashText('a')).not.toBe(hashText('b'));
  });
});

describe('diffSnapshots', () => {
  const snap = (id: string, hash: string): Snapshot => ({ id, url: `https://example.com/${id}`, hash, fetchedAt: '2026-12-09' });
  it('classifies new, changed and unchanged sources', () => {
    const prev = { a: snap('a', 'h1'), b: snap('b', 'h2') };
    const next = [snap('a', 'h1'), snap('b', 'h9'), snap('c', 'h3')];
    expect(diffSnapshots(prev, next)).toEqual([
      { id: 'a', kind: 'unchanged' },
      { id: 'b', kind: 'changed' },
      { id: 'c', kind: 'new' },
    ]);
  });
});

describe('failure tracking', () => {
  it('counts consecutive failures and resets on success', () => {
    let s = recordFailure({}, 'mol', 'timeout', '2026-12-07');
    s = recordFailure(s, 'mol', 'timeout', '2026-12-08');
    expect(s.mol.count).toBe(2);
    expect(s.mol.since).toBe('2026-12-07');
    expect(idsNeedingAlert(s)).toEqual([]);
    s = recordFailure(s, 'mol', '503', '2026-12-09');
    expect(idsNeedingAlert(s)).toEqual(['mol']);
    expect(s.mol.lastError).toBe('503');
    s = recordSuccess(s, 'mol');
    expect(s.mol).toBeUndefined();
  });
  it('does not mutate its input', () => {
    const before = {};
    recordFailure(before, 'x', 'e', '2026-12-09');
    expect(before).toEqual({});
  });
});
```

- [ ] **Step 2: 確認失敗，再實作**

Run: `npx vitest run tests/snapshot.test.ts`
Expected: FAIL，找不到 `../src/lib/snapshot`。

`src/lib/snapshot.ts`:
```ts
import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';

export interface Snapshot {
  id: string;
  url: string;
  hash: string;
  fetchedAt: string;
}

export type ChangeKind = 'new' | 'changed' | 'unchanged';

export function extractText(html: string, selector?: string): string {
  const $ = cheerio.load(html);
  $('script, style, noscript, nav, header, footer').remove();
  const scope = selector ? $(selector) : $('body');
  return scope.text().replace(/\s+/g, ' ').trim();
}

export function hashText(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

export function diffSnapshots(
  prev: Record<string, Snapshot>,
  next: Snapshot[],
): { id: string; kind: ChangeKind }[] {
  return next.map((n) => {
    const old = prev[n.id];
    const kind: ChangeKind = !old ? 'new' : old.hash === n.hash ? 'unchanged' : 'changed';
    return { id: n.id, kind };
  });
}

export type FailureState = Record<string, { count: number; lastError: string; since: string }>;

export function recordFailure(state: FailureState, id: string, error: string, date: string): FailureState {
  const prev = state[id];
  return {
    ...state,
    [id]: { count: (prev?.count ?? 0) + 1, lastError: error, since: prev?.since ?? date },
  };
}

export function recordSuccess(state: FailureState, id: string): FailureState {
  const { [id]: _removed, ...rest } = state;
  return rest;
}

export function idsNeedingAlert(state: FailureState, threshold = 3): string[] {
  return Object.entries(state).filter(([, v]) => v.count >= threshold).map(([id]) => id);
}
```

- [ ] **Step 3: 確認通過**

Run: `npx vitest run tests/snapshot.test.ts`
Expected: PASS（8 tests）。若 `extractText` 的 "restricts to a selector" 測試失敗，確認 `$('script, style, noscript, nav, header, footer').remove()` 是在選取 `scope` 之前執行。

- [ ] **Step 4: 進入點腳本**

`data/state/snapshots.json`:
```json
{}
```

`data/state/failures.json`:
```json
{}
```

`scripts/fetch-sources.ts`:
```ts
import { readFileSync, writeFileSync } from 'node:fs';
import { today } from '../src/lib/dates';
import {
  diffSnapshots, extractText, hashText, idsNeedingAlert, recordFailure, recordSuccess,
  type FailureState, type Snapshot,
} from '../src/lib/snapshot';

const USER_AGENT = 'NowGistBot/0.1 (+https://github.com/tmwf1475/nowgist)';
const SNAP_FILE = 'data/state/snapshots.json';
const FAIL_FILE = 'data/state/failures.json';

interface Source { id: string; name: string; url: string; selector?: string }

const sources: Source[] = JSON.parse(readFileSync('sources.json', 'utf8'));
const prev: Record<string, Snapshot> = JSON.parse(readFileSync(SNAP_FILE, 'utf8'));
let failures: FailureState = JSON.parse(readFileSync(FAIL_FILE, 'utf8'));
const date = today();

const fetched: Snapshot[] = [];
const failed: { id: string; error: string }[] = [];

for (const s of sources) {
  try {
    const res = await fetch(s.url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = extractText(await res.text(), s.selector);
    if (text === '') throw new Error('empty content (selector may be wrong or page layout changed)');
    fetched.push({ id: s.id, url: s.url, hash: hashText(text), fetchedAt: date });
    failures = recordSuccess(failures, s.id);
  } catch (e) {
    const error = (e as Error).message;
    failed.push({ id: s.id, error });
    failures = recordFailure(failures, s.id, error, date);
  }
}

const changes = diffSnapshots(prev, fetched);
const next = { ...prev };
for (const f of fetched) next[f.id] = f;

writeFileSync(SNAP_FILE, JSON.stringify(next, null, 2) + '\n');
writeFileSync(FAIL_FILE, JSON.stringify(failures, null, 2) + '\n');

const report = {
  date,
  changed: changes.filter((c) => c.kind !== 'unchanged').map((c) => ({
    ...c,
    url: sources.find((s) => s.id === c.id)?.url,
  })),
  failed,
  alerts: idsNeedingAlert(failures),
};
console.log(JSON.stringify(report, null, 2));
```

- [ ] **Step 5: 選定實際的公告列表頁並實測**

這一步需要判斷：

1. 與使用者決定第一批 2–3 個來源（建議從 Task 2 探測成功的部會挑，例如勞動部、衛生福利部、教育部）。
2. 用瀏覽器或 WebFetch 找到每個部會「最新消息／公告」列表頁的實際網址，以及能只框住公告列表區塊的 CSS selector（避免瀏覽人次、日期戳記造成每天都變）。
3. 更新 `sources.json`：把 `url` 換成列表頁網址，加上 `"selector": "..."`；首頁探測用的項目可以保留或刪除。

Run: `npm run fetch`（執行兩次）
Expected: 第一次所有來源都是 `new`；**第二次必須全部不出現在 `changed`**。若第二次仍顯示 `changed`，代表 selector 框到了會變動的內容（如瀏覽人次），調整 selector 直到穩定。

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: source fetching with content hashing and failure tracking" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

---

### Task 12: Agent 規則、起草指示與排程

**Files:**
- Create: `CLAUDE.md`, `docs/agent/DRAFTING.md`
- Modify: `docs/source-probe.md`

這個 Task 的檔案是給 agent 讀的指示，寫得精確比寫得完整重要。

- [ ] **Step 1: 建立 agent 規則**

`CLAUDE.md`:
```markdown
# NowGist agent rules

This repo is a public static site. Read `docs/superpowers/specs/2026-12-09-subsidy-site-design.md` before changing anything.

## Hard rules
- NEVER merge a pull request. Open it and stop; a human merges.
- NEVER invent or estimate a number, date, or eligibility rule. If the official page does not state it clearly, set `"status": "needs-review"` and leave the value as "待確認".
- Every key value (amount, deadline, age limits, counties, statuses, children, renting, income bands) needs an `evidence` entry whose `quote` is copied verbatim from the official page. `npm run validate` enforces that the field is covered; YOU must make sure the quote really appears on the page.
- NEVER put sample or test data in `data/subsidies/`. Fixtures belong in `tests/fixtures/`.
- NEVER commit secrets, tokens, or personal data.
- Do not edit files outside `data/`, `sources.json`, and `docs/agent/` during a drafting run.

## Before opening any PR
`npm run validate && npm test && npm run build && npm run smoke -- dist` must all pass.

## Commit and PR conventions
- Branch: `draft/YYYY-MM-DD`.
- Commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- PR description ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
```

- [ ] **Step 2: 建立每日起草指示**

`docs/agent/DRAFTING.md`:
```markdown
# Daily drafting run

You are the scheduled NowGist drafting agent. Follow these steps exactly.

1. `git checkout main && git pull`, then `npm ci`.
2. Run `npm run fetch` and read the JSON report it prints.
3. If `changed` is empty and `alerts` is empty: stop. Do not open a PR.
4. For each entry in `changed`: open its `url`, read the official announcements, and decide whether any subsidy is new, changed, or withdrawn.
   - New or changed: create or update `data/subsidies/<id>.json` following `src/lib/schema.ts`. Quote the official wording in `evidence`. Set `lastVerified` to today's date (Asia/Taipei). If anything is unclear, use `"status": "needs-review"`.
   - Withdrawn or past deadline: set `"status": "expired"`; do not delete the file.
5. Run `npm run validate && npm test && npm run build && npm run smoke -- dist`. Fix your own data until they pass. Never weaken the schema or tests to make them pass.
6. Create branch `draft/<today>`, commit the data changes together with the updated `data/state/*.json`, push, and open a PR.
7. PR description must contain, for each touched subsidy: the name, "new / changed / expired", the official source link, and a one-line summary of what changed. Put anything marked `needs-review` in its own list at the top.
8. If `alerts` is non-empty, list those source ids and their `lastError` at the top of the PR description (or, if there is no data change, open a GitHub issue titled "Source unreachable: <id>" with `gh issue create`).
9. Stop. Do not merge.

Why the state files travel with the PR: if the PR is closed without merging, `main` still holds the old snapshot, so tomorrow's run will detect the change again instead of silently losing it.
```

- [ ] **Step 3: Commit 並推送**

```bash
git add -A
git commit -m "docs: agent rules and daily drafting instructions" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git push
```

- [ ] **Step 4: 在雲端環境做一次連線探測（使用者操作）**

由使用者輸入 `/schedule`，建立一個「一次性」的雲端任務，內容為：

> Clone https://github.com/tmwf1475/nowgist, run `npm ci` then `npm run probe`, and report the full output.

把輸出貼到 `docs/source-probe.md` 的「Claude Code 雲端」那一列。

判斷：
- 所有選定來源都是 `ok`／`redirect` → 繼續 Step 5（雲端排程）。
- 有來源是 `blocked`／`error` → 該來源改用本機排程（Step 6），或換來源。

- [ ] **Step 5: 建立每日雲端排程（使用者操作，需先確認）**

由使用者輸入 `/schedule`，建立每日任務（時間建議台灣早上 7 點），指示內容：

> Clone https://github.com/tmwf1475/nowgist and follow `docs/agent/DRAFTING.md` exactly. Read `CLAUDE.md` first.

驗收：第一次執行後，若來源有變更，`tmwf1475/nowgist` 出現一個 `draft/<日期>` 的 PR，且 CI 通過、PR 描述符合 DRAFTING.md 第 7 步格式。沒有變更時不應出現 PR。

- [ ] **Step 6:（備案）本機 cron**

只在雲端連不到來源時才做。

```bash
crontab -e
# 加入一行（台灣時間早上 7 點；注意本機時區）：
0 7 * * * cd /home/chieh/work/projects/nowgist && claude -p "Follow docs/agent/DRAFTING.md exactly. Read CLAUDE.md first." >> /home/chieh/nowgist-cron.log 2>&1
```
Expected: 隔天 `nowgist-cron.log` 有輸出；本機電腦需要開機。

---

### Task 13: 第一批真實資料

**Files:**
- Create: `data/subsidies/*.json`（約 10–20 個）

這一步的內容由 agent 起草、使用者審核，所以驗收標準比步驟更重要。

- [ ] **Step 1: 與使用者決定第一批 2–3 個來源與範圍**

建議優先挑「全國性、條件明確、有明確官方公告頁」的補助，避開條件複雜或需要個案審核的項目。把決定寫進 `sources.json`（Task 11 已設定）。

- [ ] **Step 2: 由 agent 起草**

在這個 session 或一次性雲端任務中，依 `CLAUDE.md` 與 `docs/agent/DRAFTING.md` 的規則，從選定來源起草 10–20 項補助，開 PR（分支 `draft/first-batch`）。

- [ ] **Step 3: 使用者逐項審核**

對每一項，使用者對照 PR 描述中的官方連結，確認：
1. 金額、截止日、年齡、縣市等數字與原文一致。
2. `evidence` 的每一句引文真的出現在官方頁面上。
3. 有疑慮的項目改為 `needs-review`（不會公開顯示）。

- [ ] **Step 4: CI 通過後由使用者合併**

Run（確認用）: `gh pr checks <PR 編號>`
Expected: `check` 為 pass。合併後 `main` 上 `npm run build` 的 `dist/zh-tw/subsidies/` 底下出現對應頁面。

驗收：
- `npm run validate` 與 `npm run smoke -- dist` 通過。
- 用 `npm run dev` 打開 `/zh-tw/check/`，輸入一組已知條件，抽查 3 項結果與官方規定相符。
- 沒有任何範例或測試資料出現在 `data/subsidies/`（`grep -ril "範例" data/subsidies/` 應該沒有輸出）。

---

### Task 14: 部署與上線檢查

**Files:** 無程式變更（Cloudflare 與網域設定，由使用者在網頁操作）

- [ ] **Step 1: 購買網域（使用者操作）**

向網域商查詢並購買 `nowgist.com`（備案 `.co`、`.io`）。DNS 查詢沒有紀錄不代表買得到，以網域商結果為準。若購買的不是 `.com`，更新 `astro.config.mjs` 的 `site`，並一併改 `README.md` 與設計文件中的網域。

- [ ] **Step 2: 連接 Cloudflare Pages（使用者操作）**

1. Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git → 選 `tmwf1475/nowgist`。
2. Build command：`npm run build`；Build output directory：`dist`。
3. Environment variable：`NODE_VERSION` = `22`。
4. 部署完成後打開 `*.pages.dev` 網址，確認首頁、`/zh-tw/`、`/zh-tw/check/`、`/about/`、`/privacy/` 都能開。

- [ ] **Step 3: 綁定網域（使用者操作）**

在 Pages 專案的 Custom domains 加入購買的網域，依指示設定 DNS，等待憑證啟用，確認 `https://<網域>/` 可開。

- [ ] **Step 4: 上線後檢查**

Run: `curl -sI https://<網域>/zh-tw/ | head -1`
Expected: `HTTP/2 200`

另外手動確認：網頁頁尾有「非政府網站」聲明、每個補助頁有「回報資料錯誤」連結與核對日期。

- [ ] **Step 5: AdSense 申請前的檢查清單（不在本計畫實作）**

等到全部符合再申請，不符合就先補內容：
1. 已有自己的網域並且是 HTTPS。
2. 已審核通過的補助頁面累積到足夠數量（具體門檻 Google 沒有公布，先做到 20 頁以上、每頁都有實質內容）。
3. 隱私權政策頁面已更新，說明廣告與 Cookie（Task 8 的 `privacy.astro` 目前寫「尚未使用廣告」，加入廣告前必須先改）。
4. 廣告版位不放在資格檢查的按鈕旁。

---

## Self-Review 紀錄

**Spec 涵蓋檢查：**

| Spec 要求 | 對應 Task |
|---|---|
| 靜態網站、Cloudflare Pages、自有網域 | 1、14 |
| 資料流程：排程→抓取→起草→PR→人工合併→部署 | 11、12、13、14 |
| 資料模型（來源、資格、金額、截止、核對日、依據、狀態） | 3 |
| 頁面：首頁、補助頁、分類、資格檢查、關於／隱私／聯絡 | 6、7、8（分類以列表頁分組呈現；聯絡以 GitHub issue 連結代替 email） |
| 資格檢查三種結果、無法判斷歸 verify | 5、7 |
| 結果附官方連結與聲明、已截止不列入符合 | 6、7（Task 7 的 `check.astro` 已過濾 `expired`） |
| 金額試算只做公式明確者 | 第一版不做公式試算，只顯示官方金額（刻意縮小範圍） |
| 格式檢查／原文依據／人工合併／過時標示／回報錯誤 | 3、6、10、12 |
| 抓取失敗跳過並記錄、連續 3 天通知 | 11、12 |
| agent 無法判斷標記待確認、變更以 PR 標明 | 3、12 |
| 測試：邊界值、資料驗證、煙霧測試、PR 自動執行 | 3、5、9、10 |
| 備案：雲端連不到改本機 cron | 2、12 |

**已知的刻意取捨：**
- 「聯絡」頁面用 GitHub issue 取代，避免公開 email。
- 分類頁併入 `/zh-tw/` 列表（依分類分組），不另建分類網址；之後流量需要時再拆。
- 金額試算第一版不做，只顯示官方金額原文。
- sitemap 先不做，之後上線有內容再加。

**型別一致性：** `Profile`、`Verdict`、`evaluate`（Task 5）與 Task 7 的使用一致；`SubsidyView`、`loadSubsidies`（Task 6）與 Task 7、9 的使用一致；`FailureState`、`Snapshot` 相關函式名稱在 Task 11 的測試、實作與腳本中一致。

**需要執行時實測驗證的地方：**
- Astro 6 與 zod 4 的 API 細節（`getStaticPaths` 寫法、`z.string().url()`、`superRefine`）以各 Task 的「建置／測試通過」為準，若版本行為不同，依錯誤訊息微調，但不得放寬測試。
- Task 11 Step 5 的 CSS selector 必須用真實頁面實測到「連續兩次抓取雜湊相同」。
- 雲端環境能否連到政府網站（Task 12 Step 4）。
