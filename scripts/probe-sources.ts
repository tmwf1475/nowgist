import { readFileSync } from 'node:fs';
import { classifyProbe } from '../src/lib/probe';

export const USER_AGENT = 'NowGistBot/0.1 (+https://github.com/tmwf1475/nowgist)';

const sources: { id: string; name: string; url: string }[] = JSON.parse(
  readFileSync('sources.json', 'utf8'),
);

for (const s of sources) {
  const started = Date.now();
  let status: number | null = null;
  let finalUrl = s.url;
  try {
    const res = await fetch(s.url, {
      headers: { 'user-agent': USER_AGENT },
      signal: AbortSignal.timeout(15_000),
    });
    status = res.status;
    finalUrl = res.url;
  } catch {
    status = null;
  }
  const ms = Date.now() - started;
  console.log(`${s.id}\t${classifyProbe(status)}\t${status ?? 'ERR'}\t${ms}ms\t${finalUrl}`);
}
