# 台北景點試辦 Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Add up to 10 Taipei attraction guides (zh + en) that cite official pages, with openly licensed photos credited on the page.

**Architecture:** Reuse the travel guide model (region `台北`, topic `local`) so search, hubs, related links and English translation work unchanged. Add one new destination "台北景點". Photos live outside the guide JSON (`data/photos/<slug>.json` plus `public/img/attractions/<file>`), so the translation hashing is untouched; a `Photos.astro` component renders them with creator, licence and source link.

**Tech Stack:** Astro, TypeScript, zod, vitest; Wikimedia Commons API for licence data.

**Spec:** user request 2026-12-23 (「先做台北的景點當試辦」, first 10 from the pasted list).

## Global Constraints

- Never invent or estimate a number, date, opening hour or price: each must be quoted verbatim from an official page. If it cannot be read, write 「未查到」 in the article or skip the attraction.
- Photos only from Wikimedia Commons with a CC licence (or public domain / government open licence), downloaded to our own folder, never hotlinked. Each photo records creator, licence, licence URL and source URL, and is credited on the page. No verified licence means no photo.
- Articles follow the existing rules: at least 1,000 zh characters, one flow diagram, one table, English version, every source quote a substring of the fetched page.
- Do not merge any PR; do not go live before the AdSense review result. Branch `draft/2026-12-18-batch-work-family` (PR #77).

## Task 1: Destination and photo infrastructure
**Files:** Modify `src/lib/guide-taxonomy.ts` (DESTINATIONS: add `taipei`, label 台北景點 / Taipei sights, regions ['台北']); Create `src/lib/photos.ts`, `src/components/Photos.astro`; Modify `src/components/views/GuidePage.astro`; Test `tests/photos.test.ts`, `tests/guide-taxonomy.test.ts`.
- [ ] Test: every `data/photos/*.json` has a matching guide, an existing image file, non-empty creator/licence/licenceUrl/sourceUrl (https), a licence from the allowed list, zh and en alt text; every file in `public/img/attractions` is referenced.
- [ ] Implement loader and component (figure, img with width/height, loading=lazy, caption with credit).
- [ ] Test and implement the `taipei` destination.

## Task 2: Source check for the 10 attractions
- [ ] For each of 故宮、台北 101、總統府、龍山寺、士林夜市、貓空纜車、北投溫泉博物館、擎天崗、華山 1914、台北植物園, fetch the official page; keep only attractions where opening hours, fee and transport can be quoted. Record skips with the reason.
- [ ] For each kept attraction, find one Commons photo with a CC licence; read the licence from the Commons API; download it.

## Task 3: Write the articles
- [ ] One batch file per attraction group; run the existing generator, visuals and tests.

## Task 4: Ship
- [ ] `npm run validate && npm test && npm run build && npm run smoke -- dist`, commit, push, update the PR #77 body, report skips and unchecked items.
