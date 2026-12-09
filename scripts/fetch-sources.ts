import { readFileSync, writeFileSync } from 'node:fs';
import { today } from '../src/lib/dates';
import {
  diffSnapshots, extractText, hashText, idsNeedingAlert, pruneToSources, recordFailure, recordSuccess,
  type FailureState, type Snapshot,
} from '../src/lib/snapshot';

const USER_AGENT = 'NowGistBot/0.1 (+https://github.com/tmwf1475/nowgist)';
const SNAP_FILE = 'data/state/snapshots.json';
const FAIL_FILE = 'data/state/failures.json';

interface Source { id: string; name: string; url: string; selector?: string }

const sources: Source[] = JSON.parse(readFileSync('sources.json', 'utf8'));
const ids = sources.map((s) => s.id);
const prev: Record<string, Snapshot> = pruneToSources(JSON.parse(readFileSync(SNAP_FILE, 'utf8')), ids);
let failures: FailureState = pruneToSources(JSON.parse(readFileSync(FAIL_FILE, 'utf8')) as FailureState, ids);
const date = today();

const fetched: Snapshot[] = [];
const failed: { id: string; error: string }[] = [];

for (const s of sources) {
  try {
    const res = await fetch(s.url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = extractText(await res.text(), s.selector);
    if (text === '') throw new Error('empty content (selector may be wrong or page layout changed)');
    fetched.push({ id: s.id, url: s.url, hash: hashText(text), fetchedAt: date });
    failures = recordSuccess(failures, s.id);
  } catch (e) {
    const error = (e as Error).message;
    failed.push({ id: s.id, error });
    failures = recordFailure(failures, s.id, error, date);
  }
}

const changes = diffSnapshots(prev, fetched);
const next = { ...prev };
for (const f of fetched) next[f.id] = f;

writeFileSync(SNAP_FILE, JSON.stringify(next, null, 2) + '\n');
writeFileSync(FAIL_FILE, JSON.stringify(failures, null, 2) + '\n');

const report = {
  date,
  changed: changes.filter((c) => c.kind !== 'unchanged').map((c) => ({
    ...c,
    url: sources.find((s) => s.id === c.id)?.url,
  })),
  failed,
  alerts: idsNeedingAlert(failures),
};
console.log(JSON.stringify(report, null, 2));
