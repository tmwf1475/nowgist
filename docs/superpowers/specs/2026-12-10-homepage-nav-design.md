# Homepage, navigation and search design

Date: 2026-12-10
Builds on: `2026-12-09-subsidy-site-design.md`. Scope: header navigation, site search, homepage, and the new pages they need. Out of scope: the single-subsidy page and the eligibility engine logic.

## Goals
- A visitor reaches any service from the header in at most two steps.
- Search finds a subsidy by name or plain-language keyword without any server.
- The homepage leads with the eligibility check and what is closing soon.

## Global constraints
- Static Astro site; no runtime server, no external search service.
- Search and menus run in the browser; search keywords and checker answers stay in the browser (search uses a URL fragment, not a query string).
- Menus work with keyboard and touch, and the top-level items are real links so the site is usable without JavaScript.
- New-tab rule: only links to external (official) sites open in a new tab, with an external-link icon and `rel="noopener"`. Internal links open in the same tab.
- Pages for sections with no content are labeled "即將推出", carry `noindex`, and show an explanation, never an empty list.
- No sample data in `data/subsidies/`.

## Navigation (header)
Two rows. Row 1: brand and one wide search box. Row 2: five top-level items.

| Top level (links to an overview page) | Second level |
|---|---|
| 資格審查 → `/zh-tw/check/` | 一般資格檢查; scenario shortcuts: 育兒家庭, 長者, 租屋與購屋, 失業與就業, 身心障礙 (each is `/zh-tw/check/?scenario=<key>`) |
| 補助查詢 → `/zh-tw/subsidies/` | By category (住宅, 家庭, 教育, 就業, 長者, 其他) → `/zh-tw/category/<key>/`; by county (六都 plus 「其他縣市」) → `/zh-tw/county/<name>/`; 即將截止; 最近新增 |
| 時事新聞 → `/zh-tw/news/` | Greyed 即將推出 placeholders (補助新規, 法規修正, 截止提醒); all lead to the one coming-soon page |
| 娛樂消息 → `/zh-tw/entertainment/` | None yet; coming-soon page |
| 關於 → `/about/` | 資料來源與方法, 回報錯誤, 隱私權政策 |

Desktop: hovering a top-level item for about 150 ms opens a full-width panel with 2-3 columns, each with a group title, and one short description line per item. Click, Enter or Tab focus also opens it (`aria-expanded` on a button next to the link). Escape closes it. Mobile: hamburger; each top-level item expands as an accordion; the search box stays at the top.

## Search
- Build step generates `/zh-tw/search-index.json` from the validated data: `id`, `name`, `agency`, `summary`, `category`, `counties`, and a `keywords` array.
- Matching is substring on the lower-cased, NFKC-normalised query over name, agency, summary and keywords. A small synonym table maps everyday words to terms (for example 生小孩 → 生育, 房租 → 租金). Name matches rank above summary matches. No tokenizer library.
- While typing: up to 8 suggestions (name and county), arrow keys to select, Enter to open. Enter with no selection goes to `/zh-tw/search/#q=<query>` (a URL fragment, so the query is never sent to the server); the results page reads `#q=` first and falls back to `?q=` for old links. Without JavaScript the plain form falls back to `?q=`, which the page cannot use (search needs JavaScript).
- Results page lists all matches. With no matches it says so and links to the eligibility check and the category pages.

## Homepage (`/zh-tw/`)
1. Hero: one-line description, large search box, a prominent button 「資格檢查：我可能符合哪些補助？」.
2. 即將截止: subsidies whose deadline is within 30 days, as cards with the deadline.
3. 情境入口: six cards (生小孩, 長輩, 租屋與購屋, 失業與就業, 身心障礙, 學生) linking to scenario shortcuts or categories.
4. 依縣市看: six-city buttons plus 「其他縣市」.
5. 最近新增: the 6 most recently verified subsidies by `lastVerified`.
6. Trust note: data come from official sources with the check date; independent site, not a government site.

## New pages
`/zh-tw/search/`, `/zh-tw/category/<key>/`, `/zh-tw/county/<name>/`, `/zh-tw/news/`, `/zh-tw/entertainment/`, `/zh-tw/search-index.json`. Category and county pages are generated at build time. The build smoke test must cover all of them and their internal links.

## Eligibility check change
`/zh-tw/check/` reads `?scenario=` and pre-fills the form: 育兒家庭 sets children, 長者 sets age 65, 租屋與購屋 sets renting, 失業與就業 sets status jobseeker, 身心障礙 only scrolls to the form with the note that disability status is a manual check, 學生 sets status student. Unknown values are ignored. Nothing else in the checker changes.

## Testing
- Unit tests: search ranking and synonyms, scenario-to-form mapping, search-index generation, category and county grouping.
- Build smoke: every new page exists, internal links resolve, coming-soon pages carry `noindex`.
- Manual check in a browser at desktop and mobile widths: hover, click, keyboard and Escape on the menu; suggestions while typing.

## Not now
News and entertainment content, English navigation, search-as-you-type analytics, and ads placement. Each needs its own spec.
