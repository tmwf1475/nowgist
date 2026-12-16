# Life guides (生活指南) and 2027 holiday articles — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (inline; no subagents unless the user asks). Steps use checkbox syntax.

**Goal:** Publish the user's topic list of 2026-12-16 as sourced zh + en articles at the depth of the existing guides.

**Architecture:** Articles stay `data/guides/<slug>.json` (same schema, pages, search, diagrams, translation). New non-travel topics mark an article as 生活指南; it is listed on a new `/life/` hub and left out of the travel lists.

**Spec:** user's list "NowGist 完整主題推薦清單" (rows A1–J8), order of its "前 30 篇".

## Global Constraints

- Never invent or estimate a number, date or rule. Only what a fetched official page states; otherwise leave it out or write 「待公告 / 請查官網」.
- Every source lists verbatim quotes, checked by script against the fetched text. `checked` = date fetched.
- Every article: data/guides + data/en (`scripts/en.ts pack`) + data/en-quotes.json if needed + data/visuals (`scripts/visuals.ts stamp/check`).
- Medical rows: system and procedure only. Finance rows: no product recommendations or rankings.
- A row with no reliable official source is skipped and listed under "Skipped" with the reason.
- Before a PR: validate, test, typecheck, build, smoke. Do not merge until every batch is written (user, 2026-12-16).
- Out of scope: the new calculators marked （新）. Link existing tools only (overtime, annual leave, severance, unemployment, maternity, loan, date calc).

## Overlaps: update or merge, never a second article

- B3 → J1; I18 → J7.
- I1 `japan-tax-free-refund`, I2 `japan-departure-tax`, I3 `visit-japan-web`, I4 `japan-tax-refund-kiosk`, I6 `japan-accommodation-tax` exist. So do `taiwan-duty-free`, `korea-e-arrival`, `taiwan-passport`.
- Before writing any row, search data/guides for an existing article on the same question.

## Tasks

- [x] **1. Life section.** `guide-taxonomy.ts`: topics `holiday, tax, labor, fraud, admin, money, health, education, consumer` + `LIFE_TOPICS`, `isLife(g)`; tests in `tests/guide-taxonomy.test.ts`. `/zh-tw/life/` and `/en/guides/life` equivalent hub, nav item, home block; travel index, travel cards and destinations exclude life articles; article breadcrumb says 生活指南. Sitemap and smoke cover the hub.
- [x] **2. Holidays (ships first in order):** J1, J2, J3, J4, J5, J8, J7, J6.
- [x] **3. Work and pay:** A1, A2, A3, A5, A17, B2.
- [x] **4. Work tools and rent:** B1, B4, B6, B7, D7.
- [x] **5. Japan:** check I1–I4, I6; write I5, I7, I13.
- [x] **6. Tax and invoices:** H1, A15, A6, A7, A14, C1.
- [x] **7. Rest of A and B:** A4, A8–A13, A16, A18, B5, B8–B12.
- [ ] **8. C:** C2–C10. **D:** D1–D6, D8–D14.
- [ ] **9. E:** E1–E10. **F:** F1–F8.
- [ ] **10. G:** G1–G8. **H:** H2–H10.
- [ ] **11. Rest of I:** I8–I12, I14–I17.
- [ ] **12. Final:** privacy/about wording covers life articles, full checks, review, PR.

Per batch: fetch official pages → write zh → verify quotes → en + visuals → validate, test, build → commit. Tick the box.

## Skipped

- A3: the 2027 health insurance rate and amount table could not be read (nhi.gov.tw returns 403). Article explains the calculation from the law only; A2/A5 state no health premium amounts.

### Not yet written (2026-12-16, after 72 articles)

No official source fetched yet, or the topic changes too often / would need rankings:
- C4, C5, C6, C8, C10
- D8, D11, D12, D14
- E1, E2, E3, E4, E8, E9, E10 (E3/E4 would rank banks or rates — out of scope unless reframed)
- F1 (nhi.gov.tw returns 403)
- G2, G3, G5, G6, G7, G8
- H2 (Taipower tariff page did not load), H3, H4, H5, H8
- I8, I9, I10, I11, I15, I16
- H9 and I17: covered by the existing taiwan-duty-free guide.

Partial: A15 omits the fuel fee; the lost-documents guide omits the health card; A3 and A4 omit NHI rates.

