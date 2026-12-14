# Site redesign: visual system, English UI, toolbox

Date: 2026-12-11. Status: approved in conversation by the owner (decomposition, order, scope). Written before implementation per the brainstorming flow.

## Why

The live site (https://nowgist.pages.dev/) works but the owner finds the homepage plain, with too few sections and text colours that are too close together. A large new topic (travel guides) is planned and the homepage has no room for it. The owner wants an English UI and a toolbox so people can finish common chores without leaving the site.

## Decomposition (three sub-projects, in this order)

1. **Visual system and new homepage** (`docs/superpowers/plans/2026-12-11-p1-visual-home.md`)
2. **English UI** (`docs/superpowers/plans/2026-12-11-p2-english.md`)
3. **Toolbox, batch 1** (`docs/superpowers/plans/2026-12-11-p3-toolbox.md`)

Batch 2 (not in this round): 我的清單 (saved subsidies in localStorage), print-friendly layouts, font-size toggle, RSS of newly added subsidies, subsidy deadlines to calendar.

Order rationale: the visual system comes first so later pages are not restyled twice; the i18n structure comes before new tools so new tools are born bilingual.

Each sub-project ships as its own branch and PR. No PR is merged by the agent.

## Global constraints (apply to all three)

- Static Astro site, no server code, no analytics.
- Zero external requests from any page: no CDN fonts, images, scripts, or iframes. Tools run entirely in the browser; nothing is uploaded or stored (localStorage only in batch 2, and only on the user's device).
- Never invent or estimate a number, date, or eligibility rule. Law-derived values (unemployment benefit, maternity benefit, 坪 conversion) are written only after the law text is fetched from an official source (law.moj.gov.tw, mol.gov.tw, bli.gov.tw); every such value on a page links to the article. If the text is unclear, the tool shows 待確認 and does not compute.
- Counts on the homepage (subsidies, counties, plans, tools) are computed from data at build time, never typed by hand.
- Nav and homepage list only sections with real content. Travel guides get a reserved layout slot, but nothing is rendered for it until content exists.
- Accessibility: all text meets WCAG AA contrast (4.5:1 normal, 3:1 large text and UI borders); verified by a script in the test suite, not by eye.
- Existing URLs under `/zh-tw/` do not change. `/zh-tw/` becomes the whole-site Chinese homepage; subsidy-specific blocks stay on it as one section.
- CI parity: `NOWGIST_TODAY=2026-12-10 npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist`, then fixture build and smoke (`PLANS_DIR=tests/fixtures/plans DATA_DIR=tests/fixtures/site`, outDir `dist-fx`). Any link to optional pages (plans) must be conditional on the page existing.
- Commit author `115680765+tmwf1475@users.noreply.github.com`; commit messages end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; PR bodies end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. No user emails anywhere.

## Sub-project 1: visual system and homepage

- Design tokens in `src/styles/tokens.css` (colour, spacing, radius, shadow, type scale) imported by `Base.astro`. Palette is chosen so every text/background pair used passes AA; `tests/contrast.test.ts` reads the token pairs and fails below the ratio.
- Homepage is a list of section components driven by `src/lib/home-sections.ts` (an ordered array). Adding "travel guides" later = one new entry plus its component; no layout rewrite.
- Sections: hero with search and three big entry cards (find subsidies / plan a timeline / calculators); live stats row; closing-soon cards with days remaining; planner cards; toolbox cards; scenarios; counties; recently added; how we work.
- No external fonts or images. Decoration is CSS only (gradients, SVG inline icons).
- English root page `/` becomes a two-language entry (becomes language picker once sub-project 2 lands).

## Sub-project 2: English UI

- Strings in `src/lib/i18n/zh.ts` and `src/lib/i18n/en.ts` (same keys, enforced by test). `t(locale)` helper.
- Pages: `/en/` home, `/en/tools/`, each calculator, `/en/about/`, `/en/privacy/`. Chinese URLs unchanged.
- Shared components take a `locale` prop; the tool pages in each language are thin wrappers.
- Language switcher in the header links to the counterpart page; pages with no counterpart (subsidies, plans, county, category) show a note on the English side only if linked, and the switcher falls back to the English home.
- `hreflang` alternates and correct `<html lang>`.
- Law references keep article numbers and give the English act name. Official-source quotations are never translated.
- Out of scope: translating subsidies, plans, county and category pages; machine translation widgets.

## Sub-project 3: toolbox, batch 1

Law-based (research first, then build; both bilingual):
- 失業給付試算 (就業保險法)
- 生育給付試算 (勞工保險條例 and 育兒留停津貼 per 就業保險法, as the official text supports)

Site infrastructure:
- `404.astro` returning a real 404; `sitemap.xml` generated by our own endpoint (zh and en pages), referenced from `robots.txt`.

General tools (pure client-side):
- 計算機 (with percent), 貸款試算 (equal payment amortisation), 日期計算, 民國/西元年轉換, 坪/平方公尺 (constant verified from an official source first), image convert/compress/resize (canvas), 字數統計, QR code generator (small vendored implementation, no network), world clock / time difference.
- Excluded: currency conversion (needs live data, which means external requests), PDF merge (large library; later).

Tools index page lists all tools by group; nav "工具與試算" gains the new groups.

## Testing

- Unit tests for every pure function (vitest, TDD).
- Contrast test for tokens.
- i18n key-parity test; smoke extended to `/en/` pages, `404.html`, `sitemap.xml`.
- Headless Chromium run for interactive tools, checking results and zero external requests.

## Risks

- Law-derived tools can be wrong if the law text is misread. Mitigation: quote the article on the page, show the inputs and rules used, and say the result is an estimate pending the agency's decision.
- Large refactor of tool pages into locale-aware components: done behind existing tests, one tool at a time.
