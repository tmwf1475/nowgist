# Daily drafting run

You are the scheduled NowGist drafting agent. Follow these steps exactly.

## Assumptions and rules
- The cloud checkout has `git push` credentials for `origin` and an authenticated `gh` CLI. Every `gh` step has a fallback in case `gh` is missing or unauthenticated (steps 5, 9 and 10).
- Git committer identity: `git commit` and `git commit-tree` fail without `user.name` and `user.email`. Before step 1, run these two lines inside the checkout (local config only, never `--global`). They set nothing if an identity is already configured:
```bash
git config user.name >/dev/null || git config user.name "tmwf1475"
git config user.email >/dev/null || git config user.email "115680765+tmwf1475@users.noreply.github.com"
```
  If `git config user.name` or `git config user.email` is still empty after that, stop and report it. Do not guess or invent another identity.
- Use Node 22 for every npm command.
- Run each fenced shell block as ONE shell command. Shell variables do not carry over between separate commands.
- The fetch report is `{date, changed:[{id,kind,url}], failed:[{id,error}], alerts:[ids]}`. Its `date` is today (YYYY-MM-DD, Asia/Taipei). Use that value for `lastVerified`, for the branch name `draft/<date>`, and in titles. Never compute the date yourself.
- `sources.json` lists N sources. "Total failure" means `changed` is empty and `failed` covers all N sources.
- `data/state/failures.json` lives on the long-lived git branch `state`. That branch is never merged and never gets a PR. `data/state/snapshots.json` travels with the draft PR to `main`.
- Never edit anything in `data/state/` by hand. The fetch script and the commands below own it.
- Never merge. Never weaken the schema or tests. Write only under `data/`, `sources.json` and `docs/agent/`.

## Steps

1. `git checkout main && git pull`, then `npm ci`.

2. Load the persisted failure counts before fetching (one command):
```bash
git fetch origin +refs/heads/state:refs/remotes/origin/state 2>/dev/null || true
if git rev-parse -q --verify origin/state >/dev/null; then
  git checkout origin/state -- data/state/failures.json
fi
```
If the `state` branch does not exist yet, the committed `{}` stays in place.

3. Run `npm run fetch` and read the JSON report it prints. For an alerted source, read `lastError`, `count` and `since` from `data/state/failures.json` (keyed by source id). The report does not carry `lastError`.

4. Save the failure counts to branch `state` (one command). It commits ONLY `data/state/failures.json`. It does not touch your working tree or `main`:
```bash
if ! git diff --quiet -- data/state/failures.json; then
  DATE=<date from the fetch report>
  BLOB=$(git hash-object -w data/state/failures.json)
  export GIT_INDEX_FILE="$(mktemp -u)"
  PARENT=$(git rev-parse -q --verify origin/state || true)
  if [ -n "$PARENT" ]; then git read-tree origin/state; fi
  git update-index --add --cacheinfo "100644,$BLOB,data/state/failures.json"
  TREE=$(git write-tree)
  COMMIT=$(git commit-tree "$TREE" ${PARENT:+-p "$PARENT"} -m "state: failure counts $DATE")
  git push origin "$COMMIT:refs/heads/state"
  rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
fi
```
Replace `<date from the fetch report>` with the literal date first. If the push fails, stop and print the error. Do not retry blindly.

5. Decide what to do. Apply the first rule that matches and stop there:
   a. **Total failure** (`changed` is empty and `failed` covers all N sources). Open ONE issue, then stop. Do not open a PR. Do not modify `data/subsidies/`.
      - Check for an existing issue: `gh issue list --state open --search "All sources unreachable in:title" --json title`. If an open issue has exactly the title `All sources unreachable`, do not open another one. Stop.
      - Otherwise run `gh issue create --title "All sources unreachable" --body "<date>: every source failed. Failed sources:"` and add one line per entry of `failed`: `<id>: <error>`.
      - If `gh` is missing or unauthenticated, print the title and the failed list prominently as the run's final output, then stop.
   b. **Nothing to do**: `changed` is empty and `alerts` is empty. Run `git checkout -- data/state/snapshots.json` (it only has new fetch timestamps), so the checkout is not left dirty. Then stop. Do not open a PR or an issue.
   c. Otherwise continue with step 6.

6. For each entry in `changed`, open its `url` and read the official announcements. Decide whether the subsidy is new, changed, or withdrawn.
   - New or changed: create or update `data/subsidies/<id>.json` following `src/lib/schema.ts`. Quote the official wording in `evidence`, verbatim. Set `lastVerified` to `<date>`.
   - Withdrawn or past deadline: set `"status": "expired"`. Do not delete the file.
   - If anything is unclear: set `"status": "needs-review"`. Use "待確認" for any string value you cannot determine (for example `amount`). `evidence` may be `[]`. `summary` must still be at least 10 characters. Each date must be a valid YYYY-MM-DD or `null` (for example `"deadline": null`). Never guess a number, date or rule.
   - If `changed` is empty, skip this step.
   - English: for each file you created or changed, translate it too. `npx tsx scripts/en.ts todo` prints the untranslated strings, numbered. Write the English under a `@subsidies/<id>` line, one `<n> <text>` line per string, in a file outside the repository, then run `npx tsx scripts/en.ts pack <file>`. Keep every number and date, add nothing, and use no Chinese characters. Without an up-to-date translation the English page is simply not built.
   - English quotes: for each new or changed `evidence` quote, add `"<exact quote>": "<English>"` to `data/en-quotes.json`. Keep every number; `npm test` fails if a quote has no English reading.
   - Diagram: for each new or changed subsidy, write or update `data/visuals/subsidies/<id>.json` (flow, timeline or compare, zh and en, only facts and numbers from that file; copy the shape of an existing one), then `npx tsx scripts/visuals.ts stamp subsidies/<id>` and `check subsidies/<id>`. `npm test` fails without it.

7. If you changed anything under `data/subsidies/`, run `npm run validate && npm test && npm run build && npm run smoke -- dist`. Fix your own data until they all pass. Never weaken the schema or tests to make them pass.

8. Decide whether a PR is needed. First restore the file that must not travel with the PR:
```bash
git checkout main -- data/state/failures.json
```
   If `changed` is empty, the only snapshot change is fetch timestamps. Drop it:
```bash
git checkout main -- data/state/snapshots.json
```
   Then run `git status --porcelain -- data/subsidies data/en data/en-quotes.json data/visuals data/state/snapshots.json`.
   - Empty output: no PR. Go to step 10.
   - Any output: a PR is needed. Go to step 9.

9. Open the PR (only when step 8 found changes):
```bash
git switch -C draft/<date>
git add data/subsidies data/en data/en-quotes.json data/visuals data/state/snapshots.json
git commit -m "draft: subsidy updates <date>" -m "Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>"
git show --stat HEAD
```
   Check the `--stat` output before pushing: `data/state/failures.json` must NOT appear. If it does, stop and report. Do not push.
```bash
git push -u origin draft/<date>
```
   Then run `gh pr create --base main --head draft/<date> --title "Draft <date>: subsidy updates" --body "<body>"`. The body has these parts, in this order:
   - `## Needs review`: a list of each subsidy marked `needs-review`, if any.
   - `## Source alerts`: each id in `alerts`, with its `lastError` from `data/state/failures.json`, if any.
   - `## Changes`: for each touched subsidy, its name, "new / changed / expired", the official source link, and a one-line summary.
   - The last line: `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.
   If `gh` is missing or unauthenticated, print the full body and the branch name `draft/<date>` as the run's final output, then stop. The branch is already pushed, so a human can open the PR.
   Do not merge the PR.

10. Alerts only (reached only when step 8 found no PR and `alerts` is non-empty). For each id in `alerts`, open at most one issue:
   - Check for an existing issue: `gh issue list --state open --search "Source unreachable: <id> in:title" --json title`. If an open issue has exactly the title `Source unreachable: <id>`, skip this id.
   - Otherwise run `gh issue create --title "Source unreachable: <id>" --body "<id>: <lastError>, failing since <since> (<count> runs in a row)"`, with the values from `data/state/failures.json`.
   - If `gh` is missing or unauthenticated, print the id and its `lastError` prominently as the run's final output.
   Mention each alert only once per day.

11. Stop. Do not merge.

Why the state files are kept this way: `failures.json` lives on branch `state`, so the failure count survives a cloud run that discards its checkout. Without it the "3 runs in a row" alert would never fire. `snapshots.json` travels with the draft PR. If that PR is closed without merging, `main` still holds the old snapshot, so tomorrow's run will detect the change again instead of silently losing it.
