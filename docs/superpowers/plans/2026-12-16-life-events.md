# Life-events Articles Implementation Plan

> **For agentic workers:** executed inline (no subagents). Steps use checkbox (`- [ ]`) syntax.

**Goal:** Write the articles in the owner's 2026-12-16 writing list that the site does not have yet, open a PR, and stop (no merge, no deploy).

**Architecture:** Each article is a new guide (`data/guides`), its English body (`data/en`, `data/en-quotes.json`) and a diagram (`data/visuals/guides`). Topics already covered by the 77 existing guides are not rewritten; small gaps are appended to the existing article.

**Tech Stack:** Astro static site, zod schemas, `scripts/en.ts`, `scripts/visuals.ts`.

## Global Constraints

- No invented or estimated numbers, dates or eligibility rules; each rests on a quote copied verbatim from an official page. Unclear means leave it out or say 待確認.
- Medical content covers the system only. No search-volume claims.
- zh and en in the same PR; English keeps every number.
- At least 1,000 Chinese characters per new article where the official pages support it; never pad.
- `checked` is 2026-12-16.
- `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist` pass.
- Do not merge the PR.

## Already covered (no new article)

| List ID | Existing guide |
|---|---|
| J1, J4 (B3) | holidays-2027 |
| J2, J3, J8 | leave-planning-2027 |
| J5 | typhoon-day-rules |
| J6, J7 (I18) | holiday-japan-trip-2027 |
| A1 | minimum-wage-2027 |
| A2, A3, A5 | take-home-pay-2027 |
| A17 | nhi-supplementary-premium |
| B1, B2 | overtime-pay-how-to, overtime and annual-leave tools |
| B4 | severance-pay-how-to, severance tool |
| B6 | unemployment-benefit-how-to, unemployment tool |
| B7, B8 | parental-leave-allowance-2027 |
| D7 | rent-subsidy-how-to |
| H1 | uniform-invoice-lottery |
| A6, A7 | tax-filing-2027 |
| A8, A9, A10 | itemized-vs-standard-deduction |
| A14 | house-land-tax-dates |
| C1 | suspicious-sms-check-165 |
| I1, I2, I4, I5, I6 | japan-tax-free-refund, japan-accommodation-tax |
| I3 | visit-japan-web |
| I7 | taiwan-duty-free |
| I8 | jr-pass |
| I13 | japan-sakura-2027 |

The list refers to `nowgist-topic-plan-100.md` for the remaining topics; that file was not provided, so they are out of scope.

## Tasks

Each task: fetch the official pages, write zh + en + diagram, `validate`, commit.

- [x] **Task 1: birth** `newborn-checklist` (K12, admin): birth registration deadline and documents, NHI enrolment, childbirth benefit, childcare allowance; links to parental-leave-allowance-2027.
- [x] **Task 2: old age** `labor-old-age-benefit` (K10 + K11, labor): eligibility age, annuity and lump sum, official formulas with a worked example, how to apply.
- [x] **Task 3: bereavement** `after-a-death-checklist` (K4, admin, hub) and `funeral-benefits` (K7, finance).
- [x] **Task 4: inheritance** `waive-inheritance` (K5, admin) and `estate-tax-filing` (K6, tax).
- [x] **Task 5: accidents** `car-accident-steps` (K1, admin, hub), `compulsory-car-insurance-claim` (K2, finance), `car-accident-mediation` (K3, admin).
- [x] **Task 6: tickets** `traffic-ticket-pay-appeal` (K8, admin, hub) and `traffic-points-suspension` (K9, admin).
- [x] **Task 7: Japan** `japan-pre-departure-checklist` (I10 + I9, entry): links to the existing Japan articles; internet options only as official pages state them.
- [x] **Task 8: gap** append fuel fee (A15) to `house-land-tax-dates`.
- [x] **Task 9: finish**: cross-link hubs and branches via `related`, run all checks, push, open the PR, stop.

## Result (2026-12-16)

- 12 new articles, fuel fee section added to house-land-tax-dates.
- Fixed parental-leave-allowance-2027: the 30-day delivery fee no longer applies and births from 2026-01-01 are topped up to NT$100,000.
- Only 2 new articles exceed 1,000 Chinese characters; the rest are about 630 to 970.
- Not proofread by a person; pages not visually checked.
