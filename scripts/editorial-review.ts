// npm run review > review.json (use npm -s for clean JSON). Signals for review, never a publication verdict.
import { readFileSync, readdirSync } from 'node:fs';
import { guideSchema, type Guide } from '../src/lib/guide-schema';
import { toEnglish } from '../src/lib/en-content';
import { isStale, today } from '../src/lib/dates';
import { notes } from '../src/lib/reader-notes';
const date = today();
const flags: { slug: string; reason: string; detail: string }[] = [];
const norm = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
function grams(text: string) {
  const g = new Set<string>();
  for (let i = 0; i + 8 <= text.length; i++) g.add(text.slice(i, i + 8));
  return g;
}
const titles = new Map<string, string>(),
  faq = new Map<string, string>(),
  postings = new Map<string, number[]>();
const records: { slug: string; size: number }[] = [];
const urls = new Set<string>();
function inspect(g: Guide, lang: 'zh' | 'en') {
  const slug = lang + '/' + g.slug;
  const flag = (reason: string, detail: string) => flags.push({ slug, reason, detail });
  function duplicate(map: Map<string, string>, value: string, label: string) {
    const key = lang + norm(value);
    const orig = map.get(key);
    if (orig) flag(label, orig);
    else map.set(key, slug);
  }
  duplicate(titles, g.title, 'same title');
  for (const f of g.faq) duplicate(faq, f.q + f.a, 'same FAQ');
  const text = norm(
    g.sections
      .flatMap((s) =>
        s.blocks.flatMap((b) => (b.type === 'table' ? b.rows.flat() : b.type === 'list' ? b.items : [b.text])),
      )
      .join('') + (notes[g.slug] ?? []).map((pair) => pair[lang === 'zh' ? 0 : 1]).join(''),
  );
  const body = grams(text);
  if (text.length < 180) flag('short body', String(text.length));
  if (isStale(g.checked, date)) flag('review date', g.checked);
  if (lang === 'zh') {
    const quotes = grams(norm(g.sources.flatMap((s) => s.quotes).join('')));
    let hits = 0;
    for (const k of body) if (quotes.has(k)) hits++;
    if (hits > body.size * 0.35) flag('overlap with cited extracts', `${Math.round((hits * 100) / body.size)}%`);
    for (const s of g.sources) urls.add(s.url);
  }
  const shared = new Map<number, number>();
  for (const k of body) {
    const ids = postings.get(k) ?? [];
    for (const i of ids) shared.set(i, (shared.get(i) ?? 0) + 1);
    ids.push(records.length);
    postings.set(k, ids);
  }
  for (const [i, count] of shared) {
    const other = records[i]!;
    const ratio = count / (body.size + other.size - count);
    if (ratio > 0.45) flag('similar body', `${other.slug} ${Math.round(ratio * 100)}%`);
  }
  records.push({ slug, size: body.size });
}
for (const file of readdirSync('data/guides')
  .filter((f) => f.endsWith('.json'))
  .sort()) {
  const g = guideSchema.parse(JSON.parse(readFileSync(`data/guides/${file}`, 'utf8')));
  inspect(g, 'zh');
  const en = toEnglish('guides', g.slug, g);
  if (en) inspect(en, 'en');
  else flags.push({ slug: g.slug, reason: 'missing or stale translation', detail: file });
}
for (const file of readdirSync('data/subsidies').filter((f) => f.endsWith('.json'))) {
  const s = JSON.parse(readFileSync('data/subsidies/' + file, 'utf8'));
  urls.add(s.sourceUrl);
  if (s.deadline && s.deadline < date) flags.push({ slug: s.id, reason: 'past deadline', detail: s.deadline });
}
const checks: Record<string, string> = {};
if (process.argv.includes('--online')) {
  // Run sequentially to limit load on publishers. A failed HEAD needs a manual check.
  for (const url of urls) {
    if (!url.startsWith('https://')) continue;
    try {
      const r = await fetch(url, { method: 'HEAD', signal: AbortSignal.timeout(9000) });
      checks[url] = String(r.status);
    } catch {
      checks[url] = 'unconfirmed';
    }
  }
}
console.log(JSON.stringify({ date, versions: records.length, sourceCount: urls.size, checks, flags }, null, 2));
