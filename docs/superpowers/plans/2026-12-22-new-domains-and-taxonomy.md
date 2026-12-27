# New life domains and taxonomy rework Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Add four life domains (租屋與居住, 銀髮與長照, 交通與車輛, 防災與緊急應變) with 5–10 new articles each, then reclassify every existing article, and rework the menu, hub, search and top-level headings so categories stay clear as articles grow.

**Architecture:** A guide's `topic` (zod enum `TOPIC_IDS`) is the only classification. `LIFE_TOPICS` marks life topics and `LIFE_GROUPS` groups them into the menu and `/life/` sections. We add new topic ids, write articles using them, then move existing guides to finer topics with one reviewed mapping script, regroup `LIFE_GROUPS`, and fix search (life guides are currently indexed with a travel label and travel keywords).

**Tech Stack:** Astro static site, TypeScript, zod, vitest, python helpers in the scratchpad for article generation.

**Spec:** the user's request of 2026-12-22 (「這4個都要寫…先多寫 5-10 篇…之後開始分類…全部做完再跟我說」) and the earlier recommendation table.

## Global Constraints

- CLAUDE.md: never merge a PR; never invent a number, date or eligibility rule (every number needs a verbatim official quote); no secrets.
- zh and `data/en` change together; every article needs `data/visuals`; ≥1,000 zh characters; one flow diagram and one table; English version.
- No invented personal experience. Medical, finance and pet topics: general information only.
- Before any PR update: `npm run validate && npm test && npm run build && npm run smoke -- dist` pass.
- Do not merge PR #75/#76/#77; push to the existing branch `draft/2026-12-18-batch-work-family`.
- Commit as tmwf1475; message ends `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

---

### Task 1: Add the four new topic ids

**Files:** Modify `src/lib/guide-taxonomy.ts`, `tests/guide-taxonomy.test.ts`

- [ ] Add to `TOPICS`/`TOPICS_EN`: `housing` 租屋與居住 / Renting and housing; `senior` 銀髮與長照 / Seniors and long-term care; `vehicle` 交通與車輛 / Vehicles and road rules; `disaster` 防災與緊急應變 / Disaster and emergency.
- [ ] Add the four ids to `LIFE_TOPICS`; add a temporary group in `LIFE_GROUPS` containing them so the existing test (every life topic is in a group) passes.
- [ ] Run `npm test`; commit.

### Task 2–5: Write new articles (one task per domain)

For each domain, research official sources, write 5–10 articles in a scratchpad batch (`arts/<batch>.py`), `./run.sh <batch> <slugs>`, `./ship.sh`. Topic ids as in Task 1. Candidate subjects (kept only if an official source can be read):

- housing: 租賃契約應記載事項與修繕、包租代管、買賣預售屋定型化契約、實價登錄、公寓大廈管理條例常見問題、租屋稅務扣除。
- senior: 長照喘息服務、輔具與居家無障礙改善、失智症、安寧療護與預立醫療、老人保護與防詐、居家服務。
- vehicle: 汽機車牌照稅與燃料費、機車考照、道路救援與事故處理、行人與自行車規則、速限與罰單、電動車與充電。
- disaster: 國家災害示警（CBS）、避難收容、淹水與地震保險、災害救助、颱風與停班課、緊急聯絡（110/119/1999）。

Skip a subject with a recorded reason when no official page is readable. Each article gets a row in `docs/topic-master.tsv` (list C, via ship.sh).

### Task 6: Reclassify existing guides

**Files:** Modify `data/guides/*.json` (`topic` field only); create `scripts/reclassify` is NOT needed (one-off script in the scratchpad).

Final taxonomy (life topics → groups):

| Group (大類) | Topics |
|---|---|
| 工作與稅務 | labor, tax |
| 居住與租屋 | housing |
| 家庭與生活手續 | family 婚姻、繼承與家庭, newcomer 新住民與外籍人士, admin 證件與戶政手續, pets 寵物與動物 |
| 銀髮與長照 | senior |
| 交通與車輛 | vehicle |
| 防災與安全 | disaster, fraud 防詐與數位安全 |
| 金錢與消費 | finance, consumer |
| 健康與教育 | health, education |
| 連假行事曆 | holiday |

- [ ] Write the slug→topic mapping, apply it with a python script, assert every life guide has exactly one topic and every group topic is used.
- [ ] Review the unchanged remainder: `admin` should contain only documents and household registration.

### Task 7: Menu, hub, search and headings

**Files:** `src/lib/guide-taxonomy.ts` (`LIFE_GROUPS`, `TOPICS` labels), `src/lib/nav.ts` (labels: 補助攻略 / 旅遊攻略 / 生活攻略), `src/components/views/LifeIndex.astro`, `src/components/GuideHub.astro`, `src/components/views/GuidePage.astro`, `src/components/home/LifeCards.astro`, `src/components/home/Hero.astro`, `src/components/SearchBox.astro`, `src/components/views/Search.astro`, `src/lib/search.ts`, `src/pages/about.astro`, `src/pages/en/about.astro`, `tests/*`.

- [ ] Search: in `buildSearchIndex`, life guides must not get the destination label or the 旅遊/出國 keywords; give them keywords `['生活', groupLabel, topicLabel]` (en: `['life', ...]`) and label `groupLabel・topicLabel`. Add a test.
- [ ] Rename the user-facing headings: 生活指南 → 生活攻略, subsidies top label → 補助攻略 (nav only), update titles/descriptions/intro copy to list the new domains.
- [ ] `LifeIndex`: jump links come from `usedLifeGroups`, so new groups appear automatically; confirm each group section renders.
- [ ] Update `tests/guide-taxonomy.test.ts` to the final groups.

### Task 8: Verify and publish

- [ ] `npm run validate && npm test && npm run build && npm run smoke -- dist`.
- [ ] Regenerate the PR #77 body; push; update the memory note; give the user a plain-language report with counts and the changed categories.
