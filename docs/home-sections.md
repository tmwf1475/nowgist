# Homepage sections

The Traditional Chinese homepage (`src/pages/zh-tw/index.astro`) renders a list of section ids returned by `homeSections()` in `src/lib/home-sections.ts`. The page maps each id to a component in a `switch`. The root page `/` is separate: a small English page with two cards (it does not mirror the homepage sections; 工具與試算 is not a homepage section).

## Adding a section

1. Add the id to the `HomeSectionId` union in `src/lib/home-sections.ts`.
2. Add a rule in `homeSections()` that pushes the id at the right position. Gate it on real content (a count or list in `HomeInput`; extend `HomeInput` and the `input` object in `index.astro` if you need new data).
3. Create the component in `src/components/home/`, reusing the classes and tokens in `home.css` (`band`, `card-grid`, `card`, `card-link`, `section-more`). The root element must be `<section class="band">`: the alternating backgrounds rely on `.band:nth-of-type(odd)`, so other elements break the rhythm.
4. Add one `case` for the id in the `switch` in `src/pages/zh-tw/index.astro`, and import the component. The `switch` has a `default` branch that assigns the id to `never`, so a registered id with no `case` fails `npm run typecheck` and throws at build time.
5. Add a test for the new rule in the `home-sections` tests, then run the CI checks listed in `CLAUDE.md`.

The reserved `travel` slot: insert `'travel'` in `homeSections()` after `'counties'` and before `'recent'` (see the `Future` comment there), and uncomment/adapt the `case 'travel'` comment in `index.astro`.

## Rule: no content, no section

Do not register a section that has no real content. A placeholder, "coming soon" card or sample data must not be added to `homeSections()`. A section is pushed only when its data exists (as `closing`, `planners` and `recent` are), and is otherwise omitted.

## Empty-state stubs for nav anchors

The nav links to `#closing` and `#recent`. When those sections are omitted, `index.astro` renders an `empty-note` paragraph with the matching `id` (inside `Stats`), so the anchors still resolve. If you add a section that the nav links to, and that can be omitted, add a similar stub.
