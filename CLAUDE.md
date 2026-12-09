# NowGist agent rules

This repo is a public static site. Read `docs/superpowers/specs/2026-12-09-subsidy-site-design.md` before changing anything.

## Hard rules
- NEVER merge a pull request. Open it and stop; a human merges.
- NEVER invent or estimate a number, date, or eligibility rule. If the official page does not state it clearly, set `"status": "needs-review"` and leave the value as "待確認".
- Every key value (amount, deadline, age limits, counties, statuses, children, renting, income bands) needs an `evidence` entry whose `quote` is copied verbatim from the official page. `npm run validate` enforces that the field is covered; YOU must make sure the quote really appears on the page.
- NEVER put sample or test data in `data/subsidies/`. Fixtures belong in `tests/fixtures/`.
- NEVER commit secrets, tokens, or personal data.
- Do not edit files outside `data/`, `sources.json`, `docs/agent/`, and the git branch `state` (it holds only `data/state/failures.json`) during a drafting run.

## Before opening any PR
`npm run validate && npm test && npm run build && npm run smoke -- dist` must all pass.

## Commit and PR conventions
- Branch: `draft/YYYY-MM-DD`.
- Commit message ends with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- PR description ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
