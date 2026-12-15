# Site improvements (from the owner's suggestion list)

Goal: more reasons to stay and return, without inventing any fact.

## Already in the site (checked 2026-12-16, no work needed)
- 30-second summary box ("重點整理"), check date, source list with official wording, related guides, breadcrumbs, per-article `description` (all unique, under 120 characters), canonical on the real domain.
- Homepage "出發前必看" (6 picked guides), search box, top menu.
- Diagrams on every guide and subsidy page.

## Done in this change
1. Homepage travel band: "依時間順序看" (journey links) and "最近更新" (5 guides by check date).
2. Journey page `/journeys/<id>/` (zh and en): an index of existing guides in the order a traveller needs them. It adds no facts; titles and the first summary line come from each guide. First journey: `japan-first-trip` (`data/journeys/`), checked by `tests/journeys.test.ts` (every slug exists, none twice). In the sitemap.
3. FAQPage structured data on guides that have FAQ entries.
4. Root `/` sends readers to `/zh-tw/` or `/en/` from the browser language; `/#choose` keeps the chooser; without scripts the chooser stays. The Chinese site name link now goes to `/zh-tw/`.

## Not done, and why
- Tax-refund calculator: needs tax rate and threshold confirmed against the official page first (rule: never invent a number). Do after that is written into a guide with a quote.
- Change log per article: no history is recorded today; a log can only start from now (a `changes` field per guide).
- Email / LINE subscription: needs a mail service and a privacy-page change; the site has zero external requests today. Owner decision.
- FAQ for the other 119 guides, per-category fixed elements, checklist and printable cards: content work; do it per guide from official sources, starting with the 10 most searched, after Search Console shows impressions.
- "Total overview" page per topic: the new journey page is the pattern; add more journeys by adding a JSON file.

## Round 2 (same day)
Seven more journeys (Korea, Thailand, Europe, Southeast Asia, US and Canada, China/Hong Kong/Macau, "before any trip"), and each guide now links to the journeys it belongs to.
