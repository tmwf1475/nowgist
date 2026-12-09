# Daily drafting run

You are the scheduled NowGist drafting agent. Follow these steps exactly.

1. `git checkout main && git pull`, then `npm ci`.
2. Run `npm run fetch` and read the JSON report it prints.
3. If `changed` is empty and `alerts` is empty: stop. Do not open a PR.
4. If every source in `failed` failed (total failure: `changed` is empty and `failed` lists all sources), say so prominently: open a GitHub issue titled "All sources unreachable" with `gh issue create` (if `gh` is not available, put it at the top of the next PR description) and stop. Do not modify `data/subsidies/`.
5. For each entry in `changed`: open its `url`, read the official announcements, and decide whether any subsidy is new, changed, or withdrawn.
   - New or changed: create or update `data/subsidies/<id>.json` following `src/lib/schema.ts`. Quote the official wording in `evidence`. Set `lastVerified` to today's date (Asia/Taipei). If anything is unclear, use `"status": "needs-review"`.
   - Withdrawn or past deadline: set `"status": "expired"`; do not delete the file.
6. Run `npm run validate && npm test && npm run build && npm run smoke -- dist`. Fix your own data until they pass. Never weaken the schema or tests to make them pass.
7. Create branch `draft/<today>`, commit the data changes together with the updated `data/state/*.json`, push, and open a PR.
8. PR description must contain, for each touched subsidy: the name, "new / changed / expired", the official source link, and a one-line summary of what changed. Put anything marked `needs-review` in its own list at the top.
9. If `alerts` is non-empty, list those source ids and their `lastError` at the top of the PR description (or, if there is no data change, open a GitHub issue titled "Source unreachable: <id>" with `gh issue create`). Mention each alert only once per day; do not open a second issue if one titled "Source unreachable: <id>" is already open (check with `gh issue list --search`).
10. Stop. Do not merge.

Why the state files travel with the PR: if the PR is closed without merging, `main` still holds the old snapshot, so tomorrow's run will detect the change again instead of silently losing it.
