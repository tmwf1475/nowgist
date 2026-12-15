# Diagrams on every guide and subsidy page

**Goal:** flowcharts, timelines and comparison charts on all travel guides and subsidy pages, in both languages.

**Design:** one data file per article (`data/visuals/<kind>/<id>.json`), drawn by `src/components/Visuals.astro`
with HTML and CSS (no images, no outside requests). Each file records the hash of the article text, so a
changed article hides its old diagram. `src/lib/visuals.ts` rejects numbers the article does not state.

**Rules:** no diagram type is forced on an article that does not support it. Plan pages are already timelines.

**Steps**
1. Format, checks, component, `scripts/visuals.ts`.
2. Eight agents write the files in batches.
3. One agent checks coverage and meaning against the articles; fix what it finds.
4. Tests, build, browser check at phone width, pull request, merge (authorised by the owner on 2026-12-15).
