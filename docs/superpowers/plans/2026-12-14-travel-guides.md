# Travel Guides (旅遊攻略) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline; no subagents). Steps use checkbox syntax.

**Goal:** A 旅遊攻略 section with about ten practical outbound-travel articles (entry rules, visas, taxes, baggage) where every number and date traces to a quoted source.

**Architecture:** One JSON file per article in `data/guides/`, validated by a zod schema and rendered by Astro pages with no Markdown library and no HTML injection. Nav, home, sitemap and smoke pick the section up only when at least one article exists.

**Spec:** this file (user request 2026-12-14: build the area, write about ten articles in the style of the pasted samples, not only Japan, start with what has real evidence).

## Global Constraints

- Never invent a number, date or rule. A claim without a fetched source is left out or written as 「請查官網」.
- Every source lists at least one verbatim quote from the fetched page; official sources are preferred and media sources are labelled.
- Articles say they are compiled from public sources with AI help, not personal experience, and show the check date.
- No external requests from any page (plain links only). No images in this batch.
- Open a PR; do not merge until the user says so.

## Article format (`src/lib/guide-schema.ts`)

`slug, title, description, region, checked, summary[], sections[{heading, blocks[{type: p|list|table|warn, ..., sources?}]}], faq[{q,a}], sources[{id,name,url,official,quotes[]}], related[]`. Every block/faq source id must exist; every source must be used; `related` slugs must exist.

## Tasks

- [x] **1. Schema and loader** — `src/lib/guide-schema.ts`, `src/lib/guides.ts` (`loadGuides(dir?)`, `GUIDES_DIR` env), tests in `tests/guides.test.ts`, include in `scripts/validate-data.ts`.
- [x] **2. Pages** — `src/pages/zh-tw/guides/index.astro`, `[slug].astro`; nav item and home block only when articles exist; sitemap; smoke checks every article page.
- [x] **3. Research** — fetch official pages, keep only what can be quoted. Candidates: 日本退稅新制, 日本出國稅, Visit Japan Web, 美國 ESTA, 英國 ETA, 歐盟 EES/ETIAS, 韓國, 泰國 TDAC, 澳洲, 紐西蘭, 加拿大, 護照申辦, 行動電源上飛機, 回台違禁品. Pick the ten with the best sources.
- [x] **4. Write** ten articles, verify every quote with a script against the fetched text, cross-link related ones.
- [x] **5. Verify** — full CI parity plus a 360px browser check; commit; open PR.

## Topic backlog (user list, 2026-12-14)

Batched by how good the sources are. A batch is written only when every number can be quoted. Numbers are the user's list numbers.

**Batch 1 (this PR):** government rules with official pages — 1 退稅新制, 2 出國稅, 3 Visit Japan Web, 18 護照, 41 ETIAS (with EES), 42 ESTA, 43 英國 ETA, 44 加拿大 eTA, 49 行李/行動電源, 17 回台禁帶肉品, 26 韓國 K-ETA, 28 泰國 TDAC.

**Batch 2 (official sources expected):** 4, 5, 9, 16, 19, 20, 21, 22, 23, 24, 27, 30, 31, 32, 33, 34, 35, 36, 45, 46, 48.

**Batch 3 (needs several official sources or per-country work):** 6, 14, 15, 29 (first confirm the tax is actually in force), 38, 39, 40, 47.

**Batch 4 (no official source for prices; needs the owner's own experience or dated operator pages, no rankings or "best" claims):** 7, 8, 10, 11, 12, 13, 25, 37, 50.

Overlaps to merge when written: 4/39, 11/37, 9/48, 10/1.

Written so far (40 articles): all of batch 1, plus from the list 4, 6 (Tokyo, Osaka, Kyoto), 7 (Suica only), 9/48, 13, 15, 16, 17, 19, 21, 22 (passport only), 23 (return to Taiwan only), 24, 27, 30, 31, 32, 33, 35, 36, 39 (Japan only), 40, 45, 46, 47. Added: 14, 38 (nine countries). Not written: 5, 34 (official sites refused or blocked), 20, 29 (no confirmed source), and 8, 10, 11, 12, 14, 25, 37, 50 (price comparisons or need first-hand experience).

## Second list (user, 2026-12-14) — PR #54
Priority: Korea and Thailand. Written (17): Korea tax refund, transport card, customs, driving; Thailand e-cigarette, cannabis, customs, driving; Vietnam e-cigarette; Angkor tickets; Schengen 90/180; EU flight rights; Taiwan flight delay rules; US device search; overseas medical reimbursement; consular emergency; travel vaccines. Skipped as already covered by the first list; the rest need price comparisons, first-hand experience, or a source that could be fetched.
Continuation batches (same day): 34 more, 91 guides in total. Stopped there: what is left needs price comparisons or first-hand experience, or the official site refuses automated fetches (Australia, Singapore, several airlines, Philippines customs) or did not load.

## Third list (PR #55)

Written from the third topic list. Not written, because no official page could be fetched or verified:
Japan luggage lockers, restaurant no-show fees, SIM/eSIM price comparison, Visit Japan Web correction steps;
currency exchange timing (rate site blocks automation), notifying the bank before travel;
Italy city taxes and Amsterdam tourist tax (city sites refused automated fetches).
Do not re-fetch sites that returned 403 or a bot challenge.
