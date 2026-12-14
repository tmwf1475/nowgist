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

- [ ] **1. Schema and loader** — `src/lib/guide-schema.ts`, `src/lib/guides.ts` (`loadGuides(dir?)`, `GUIDES_DIR` env), tests in `tests/guides.test.ts`, include in `scripts/validate-data.ts`.
- [ ] **2. Pages** — `src/pages/zh-tw/guides/index.astro`, `[slug].astro`; nav item and home block only when articles exist; sitemap; smoke checks every article page.
- [ ] **3. Research** — fetch official pages, keep only what can be quoted. Candidates: 日本退稅新制, 日本出國稅, Visit Japan Web, 美國 ESTA, 英國 ETA, 歐盟 EES/ETIAS, 韓國, 泰國 TDAC, 澳洲, 紐西蘭, 加拿大, 護照申辦, 行動電源上飛機, 回台違禁品. Pick the ten with the best sources.
- [ ] **4. Write** ten articles, verify every quote with a script against the fetched text, cross-link related ones.
- [ ] **5. Verify** — full CI parity plus a 360px browser check; commit; open PR.
