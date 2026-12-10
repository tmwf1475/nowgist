# 「我要生小孩」時間軸規劃工具設計

Date: 2026-12-10
Builds on: `2026-12-09-subsidy-site-design.md`, `2026-12-10-homepage-nav-design.md`. Scope: the first planner ("我要生小孩"), the plan data format that later planners ("被資遣了" etc.) will reuse, and the page that renders it.

## Goal
A visitor enters a due date (or birth date), county, insurance status and role, and gets one dated timeline of what to do and what they may receive, with each date derived from an official rule that is quoted in the data. It is the site's flagship tool: one coherent plan instead of a list of separate results.

## Global constraints
- Static site; the plan is computed in the visitor's browser. Nothing entered is sent or stored; no accounts.
- **Never invent or estimate a number, date, period or eligibility rule.** A step gets a computed date only if its time rule is backed by a verbatim quote from the official text. Otherwise the step is shown with 「期限請洽主管機關」 and no date.
- Plan data follows the repo's data rules: lives in `data/`, validated at build time, quotes must really appear on the cited page, no sample data in `data/`, fixtures live in `tests/fixtures/`.
- No new runtime dependencies. Internal URLs ASCII.
- Sections that exist must have content; this page is added to the nav only when the first plan is complete and merged.

## Scope decisions (agreed with the owner)
- Anchor on dates: due date before birth, actual birth date after.
- Insurance status: 勞保, 公保, 軍保, 農保, 其他或無投保 (the data for all four insurers already exists).
- One person per plan: a role toggle "我是媽媽 / 我是爸爸"; the partner's side is a short text note only.
- Not in v1: accounts, saving answers, two-parent planning, summing the total amount receivable.

## Plan data format
New directory `data/plans/`, one file per plan (`birth.json` first), validated by a zod schema in `src/lib/plan-schema.ts`.

A plan has: `id` (equals filename), `name`, `anchors` (`dueDate`, `birthDate`), `phases` (ordered: 懷孕期, 出生後前 60 天, 出生後第一年, 幼兒階段) and `steps`.

A step has:
- `id`, `title`, `summary`, `phase`.
- `subsidyId` (optional): must exist in `data/subsidies/`; the step links to that page and shows its amount.
- `appliesTo`: optional filters `roles` (mother, father), `insurance` (labor, civil, military, farmer, other), `incomeBands`, `counties`. Missing filter means "everyone".
- `timing`: either `{ kind: "none" }` (no computable date; renders 「期限請洽主管機關」) or `{ kind: "dated", anchor, offset: { amount, unit: "days"|"weeks"|"months", direction: "before"|"after" }, bound: "deadline"|"opens" }`.
- `evidence`: required whenever `timing.kind` is not `none`: `{ quote, sourceUrl }`; the quote is copied verbatim from the official page. As with subsidies, `npm run validate` only enforces that the evidence field is present; the drafter must make sure the quote really appears on the page (CLAUDE.md rule).
- `lastVerified` date.

A plan may also have two optional fields: `partnerNote` (`{ mother?, father? }`, text shown to the other role; the key is the role of the partner being described, so `father` is shown to mothers) and `notCovered` (a list of things the plan deliberately leaves out, listed in the page footer).

Build-time checks (`npm run validate` and the page loader): referenced `subsidyId` exists as a file in `data/subsidies/`; every dated step has evidence; each step's phase is declared; each dated step's anchor is listed in the plan's `anchors`; step ids are unique. Steps are sorted by phase order and date when rendered, so file order is not significant. A `lastVerified` older than 90 days is shown to visitors as the plan's verification date, not hidden.

## Questionnaire (browser)
1. 角色：媽媽或爸爸.
2. 日期：預產期, or choose 已出生 and enter the birth date (switches to post-birth mode).
3. 設籍縣市 (22 counties, optional).
4. 投保身分：勞保, 公保, 軍保, 農保, 其他或無投保 (optional; an unanswered filter matches every step, and each card shows which insurance or county it applies to).
5. 低收入戶或中低收入戶 (optional).
Without JavaScript the page shows an explanation, like the eligibility checker. The submit button is disabled in static HTML (smoke-checked).

## Timeline (browser)
- Computed by a pure function `buildTimeline(plan, answers, today)` in `src/lib/planner.ts`: filters steps by `appliesTo`, resolves dates from the anchor and offset, assigns a status (`overdue`, `soon` within 30 days, `upcoming`, `open`, `undated`; `open` = an "opens" step whose date has arrived, while an "opens" date within 30 days is shown as `upcoming`), and sorts by phase then date.
- Anchors: a step anchored on the birth date uses the entered birth date; if only a due date was entered, it uses the due date and the card says 「以預產期估算」. A step anchored on the due date is dropped once a birth date is entered. If neither date is entered, every step is shown without a date.
- The page requires one date (due or birth); the engine can build an undated list, but the page does not offer it.
- Display: four phase sections; each step is a card with date and the rule in words (e.g. 「出生日起算，期限內申請」 built from the offset), the subsidy name, amount and agency, and links to the subsidy page and official source. Status colors: gray (overdue), orange (within 30 days), green (upcoming), blue (undated, 「請洽主管機關」).
- Summary at the top: number of steps and the nearest dated one.
- Export: `.ics` calendar file generated in the browser for dated steps; print stylesheet for a clean printed list.
- Footer: verification date, 「以主管機關公告為準」, and a list of situations not covered.

## Data still to be researched (must be verified before the steps depend on them)
- 產假, 陪產檢及陪產假, 育嬰留職停薪: the leave rules and their notice periods (性別平等工作法 and related rules).
- 出生登記, 健保加保 and similar registrations: time limits and where to apply.
- 兒童預防接種 and 新生兒篩檢: schedules and who pays.
- For each existing subsidy used as a step, the official application window (for example 出生後多久內申請) must be confirmed in the quoted text; those already stated in the crawled data are reused, the rest are marked `timing: none` until verified.
These are drafted as normal data PRs (one per batch) and not merged without the owner's instruction.

## Testing
- Unit tests: plan-schema validation (missing evidence, unknown `subsidyId`, bad offset), `buildTimeline` (filters, date arithmetic including month ends and leap years, status buckets, undated steps, birth-date mode vs due-date mode), `.ics` generation (valid fields, escaping, no dated steps → no file).
- Fixture plan in `tests/fixtures/plans/` (never in `data/`).
- Build smoke: the planner page exists, its submit button is disabled in static HTML, plan data validates, internal links resolve.
- Manual browser check: complete the questionnaire, check the order and dates against the quoted rules, export and open the `.ics`.

## Out of scope for this spec
Other planners (被資遣了, 退休, 身心障礙), amount summation, saving results, translations. Each needs its own spec; the plan data format above is designed so they reuse it.
