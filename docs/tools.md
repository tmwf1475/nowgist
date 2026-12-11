# Tools toolbox guide

The tools (calculators, converters, text, image and QR tools) are static pages whose logic runs only in the visitor's browser. The registry in `src/lib/tools.ts` (`TOOLS`) is the single source of truth: the navigation, the tools index, the homepage cards, the language switcher mapping, the smoke check and the sitemap are all derived from it.

## Adding a tool

1. **Pure library and tests first.** Put the logic in `src/lib/<name>.ts` with no DOM access, and write `tests/<name>.test.ts` before the component. Edge cases and invalid input are tested there, not in the component.
2. **Research first for anything based on a law or official figure** (see below). Do this before step 1.
3. **Component** `src/components/tools/<Name>Tool.astro` taking a `locale` prop. Strings come from `t(locale)`; the component serialises the strings its script needs into a `<script type="application/json" data-i18n>` block (`jsonForScript`) and uses helpers from `src/lib/tool-dom.ts`.
4. **Two thin pages**: `src/pages/zh-tw/tools/<id>.astro` and `src/pages/en/tools/<id>.astro`, each rendering `Base` with the right `lang` and the component. Copy an existing pair.
5. **Registry entry** in `TOOLS` (`id`, `group`, `locales`). The id is the URL slug in both languages. Add the id to `iconFor()` in the same file, and to `FEATURED_TOOL_IDS` only if it should appear among the (at most 8) homepage cards.
6. **Strings in both locales**: `tools.items.<id>.{name,desc}` and a section for the tool in `src/lib/i18n/zh.ts` and `src/lib/i18n/en.ts` (see `docs/i18n.md`). English values must be real English.
7. **Nothing else.** The nav menu, the tools index, `altPath()` (language switcher and hreflang), the smoke extras and `sitemap.xml` are generated from the registry. `tests/tools.test.ts`, `tests/smoke.test.ts` and `tests/sitemap.test.ts` check this; `npm run smoke -- dist` checks the built output (every tool page exists, the index links to every tool, no empty group heading, at most 8 homepage cards plus the all-tools link, the sitemap lists every tool page, no Chinese text on English pages).

Run `npm run validate && npm test && npm run typecheck && npm run build && npm run smoke -- dist` before committing.

## Research-first rule for law-based tools

Never write a rate, threshold, formula or date from memory. For each law-based tool:

1. Write `docs/research/<topic>.md` first. Record the source URL and quote the official text verbatim (blockquotes), including the page header with the amendment date. Note version status (current text versus in-force text) and a section for what is unclear.
2. Encode the rules in the library with the quote and source URL attached to each rule.
3. Add a drift test that reads the research file and asserts every recorded quote and URL is present in it (whitespace-insensitive); see `tests/maternity.test.ts`, `tests/unemployment.test.ts` and `tests/area.test.ts`.
4. Have the quotes independently verified against the live official page (not by the author alone) and record the verification in the research file.
5. If the official text does not state something, say so on the page and in the research file; do not estimate it.

## Rules every tool follows

### No external requests

No fonts, scripts, analytics, images, or `fetch` to other origins. The headless audit counts requests to anything other than the page's own origin and expects zero. Everything the tool needs ships with the page. Entered data is never uploaded, stored or put in the URL.

### DOM safety

Never use `innerHTML`, `outerHTML` or `insertAdjacentHTML`. Build nodes with `document.createElement` / the `el()` helper and set `textContent`. SVG is built with `createElementNS` and `setAttribute`. Strings from the registry or i18n are inserted as text only.

### Accessibility checklist for new tools

New tools must meet all of them; older tools meet every item except those listed under Known exceptions.

- The form is `<form id="tool-form" novalidate>`; validation errors are written by the script, localized, in one `role="alert"` element with `tabindex="-1"` that receives focus.
- Each invalid field gets `aria-invalid="true"` and is tied to the error with `aria-describedby`; both are cleared on the next run.
- Every control has a visible `<label>`.
- The submit button is `disabled` in the static HTML and enabled by the script, so it is inert without script; a `<noscript>` notice explains this.
- Do not disable the submit button while the tool is busy (it drops focus); mark the result region `aria-busy` instead, and ignore stale async results with a run token.
- Enter must not submit or act while an IME is composing (`event.isComposing`). In a textarea, Enter stays a newline and Ctrl/Cmd+Enter submits.
- Results go in a `aria-live="polite"` container; move focus to the result heading (`tabindex="-1"`) only after an explicit submit, not on automatic re-runs. Errors use `role="alert"` and are not placed inside the live region as well.
- Exactly one `h1` per page. Colour pairs are contrast-tested (`tests/contrast.test.ts`).
- Revoke object URLs when replaced and on `pagehide`; clear the result on `pageshow` from the back/forward cache.
- Stale output is cleared when its inputs change (for example the QR code is cleared when the text is edited).

Shared helpers `showError` and `clearInvalid` in `src/lib/tool-dom.ts` write the message, set `aria-invalid="true"` on the offending controls and focus the error element; use them in new tools.

### Known exceptions

- Back/forward cache: only `image-convert`, `qr-code` and `world-clock` clear their result on `pageshow`; the other 11 tools (annual-leave, area, calculator, date-calc, loan, maternity-benefits, overtime, roc-year, severance, text-stats, unemployment) do not.
- Focus on the result heading after an explicit submit happens only in `loan`, `image-convert` and `qr-code`; the other tools leave focus on the submit button.
- `text-stats` has no Ctrl/Cmd+Enter handler. Its results update live as you type and its submit button only re-announces the counts to screen readers, so the shortcut is arguably n/a; Enter in its textarea stays a newline.

`text-stats` has no error state (every text, including an empty one, is valid), so it has no error element; the IME guard is n/a for tools without a free-text field whose Enter key submits. Re-check with these greps from the repository root:

- `grep -L novalidate src/components/tools/*Tool.astro` lists components whose form lacks `novalidate` (expect none).
- `grep -L 'role="alert"[^>]*tabindex="-1"' src/components/tools/*Tool.astro` lists components whose error element lacks `tabindex="-1"` (expect only `TextStatsTool.astro`, which has no error element).
- `grep -L 'showError\|aria-invalid' ...` and `grep -L 'aria-describedby' ...` likewise (expect only `TextStatsTool.astro`).
- `grep -L 'isComposing' ...` lists the components without an IME guard; the guard is present in `calculator`, `area`, `world-clock`, `maternity-benefits`, `image-convert` and `qr-code`, and the others have no field whose Enter key submits while text is being composed: annual-leave, loan, overtime, roc-year and unemployment use number, date, select or checkbox controls, date-calc and severance add radio buttons, and `text-stats` has a textarea in which Enter is always a newline (results are live).

Notes: `maternity-benefits` has two error elements (`#maternity-error`, `#parental-error`), both with `tabindex="-1"`. `calculator` and `world-clock` focus the error only after an explicit submit, never while typing, using the keypad, or on automatic runs. `loan` moves focus to the result heading after a successful submit.

## Dependency policy

Prefer no dependency. If one is unavoidable: exact version pin in `package.json` (no `^` or `~`), a permissive licence (MIT, BSD, ISC, Apache-2.0), no install scripts, and preferably zero transitive dependencies. Check the licence and install scripts of the published tarball, not just the repository. The only dependency used by a tool is **qrcode-generator 2.0.4** (MIT, no dependencies, no install scripts), used by `src/lib/qr.ts`. Its output is validated structurally only; the QR page tells users to test-scan a code before distributing it.

## Current tools

| Group | Tool id | Library | Tests | Research |
| --- | --- | --- | --- | --- |
| labor | `annual-leave` | `src/lib/labor.ts` | `tests/labor.test.ts` | none |
| labor | `severance` | `src/lib/labor.ts` | `tests/labor.test.ts` | none |
| labor | `overtime` | `src/lib/labor.ts` | `tests/labor.test.ts` | none |
| labor | `unemployment-benefit` | `src/lib/unemployment.ts` | `tests/unemployment.test.ts` | `docs/research/unemployment-benefit.md` |
| labor | `maternity-benefits` | `src/lib/maternity.ts` | `tests/maternity.test.ts` | `docs/research/maternity-benefits.md` |
| life | `calculator` | `src/lib/calc.ts` | `tests/calc.test.ts` | |
| life | `loan` | `src/lib/loan.ts` | `tests/loan.test.ts` | |
| life | `date-calc` | `src/lib/datecalc.ts` | `tests/datecalc.test.ts` | |
| life | `roc-year` | `src/lib/roc.ts` | `tests/roc.test.ts` | |
| convert | `area` | `src/lib/area.ts` | `tests/area.test.ts` | `docs/research/ping.md` |
| file | `text-stats` | `src/lib/textstats.ts` | `tests/textstats.test.ts` | |
| file | `image-convert` | `src/lib/image-tool.ts`, `src/lib/image-plan.ts` | `tests/image-tool.test.ts`, `tests/image-plan.test.ts` | |
| file | `qr-code` | `src/lib/qr.ts` | `tests/qr.test.ts` | |
| travel | `world-clock` | `src/lib/worldclock.ts` | `tests/worldclock.test.ts` | |

Components are `src/components/tools/<Name>Tool.astro` (for example `UnemploymentTool.astro`). The Chinese-only birth subsidy comparison (`/zh-tw/tools/birth-compare/`) is not in the registry; `src/lib/nav.ts` and the smoke script list it explicitly. Tool groups and their order are `TOOL_GROUP_ORDER` in `src/lib/tools.ts`; group headings come from `nav.*Group` strings.
