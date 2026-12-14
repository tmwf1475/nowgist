import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceStrings, toEnglish, type ContentKind } from '../src/lib/en-content';
import { isLawChangeNotice } from '../src/lib/seo';

const KINDS: ContentKind[] = ['guides', 'subsidies', 'plans'];
const read = (kind: ContentKind, file: string) => JSON.parse(readFileSync(`data/${kind}/${file}`, 'utf8'));
const items = (kind: ContentKind) => readdirSync(`data/${kind}`).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), source: read(kind, f) }));

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const numbers = (s: string) => (s.match(/\d+(,\d{3})*(\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, '')));

/** Every way an English sentence may legitimately write a number found in the Chinese one. */
function written(en: string): Set<number> {
  const out = new Set(numbers(en));
  const lower = en.toLowerCase();
  MONTHS.forEach((m, i) => { if (new RegExp(`\\b${m}\\b`).test(lower)) out.add(i + 1); });
  WORDS.forEach((w, i) => { if (new RegExp(`\\b${w}\\b`).test(lower)) out.add(i + 1); });
  return out;
}

/**
 * Numbers in the Chinese that the English does not carry, allowing for how each language writes them:
 * 萬/億 and 3萬5千, ROC years, 割/折 as percentages, 22 時 as 10 p.m., "49 歲以下" as "under 50",
 * and a lone 1, which English says as "a", "each" or "yearly".
 */
function lost(zh: string, en: string): string[] {
  const have = written(en);
  if (/\bmidnight\b/i.test(en)) have.add(24);
  const amount = (s: string) => Number(s.replace(/,/g, ''));
  const rest = zh
    .replace(/(\d{3})\.(\d{1,2})\.(\d{1,2})/g, '民國$1 $2 $3')
    .replace(/(\d+)\s*萬\s*(\d+(?:,\d{3})*)\s*(千)?/g, (_, wan, tail, k) => ` ${amount(wan) * 10_000 + amount(tail) * (k ? 1000 : 1)} `)
    .replace(/(\d+)\s*([–~～至到-])\s*(\d+)\s*萬/g, '$1萬$2$3萬');
  return [...rest.matchAll(/(民國\s*)?(\d+(?:,\d{3})*(?:\.\d+)?)\s*(萬|億|千|割|成|折|時|點|歲以下)?/g)].flatMap(([whole, roc, digits, unit]) => {
    const n = amount(digits!);
    if (n === 1 && unit !== '萬' && unit !== '億') return [];
    const forms = [n];
    if (unit === '萬') forms.push(Math.round(n * 10_000));
    if (unit === '億') forms.push(Math.round(n * 100_000_000));
    if (roc || (n >= 80 && n <= 130 && !unit)) forms.push(n + 1911);
    if (unit === '割' || unit === '成') forms.push(n * 10);
    if (unit === '千') forms.push(n * 1000);
    if (unit === '折') forms.push(100 - n * 10, n * 10);
    if ((unit === '時' || unit === '點') && n > 12) forms.push(n - 12);
    if (unit === '歲以下') forms.push(n + 1);
    return forms.some((x) => have.has(x)) ? [] : [whole.trim()];
  });
}

describe('English data', () => {
  for (const kind of KINDS) {
    it(`${kind}: keeps every number of the Chinese text`, () => {
      const problems = items(kind).flatMap(({ id, source }) => {
        const english = toEnglish(kind, id, source);
        if (!english) return []; // not translated or out of date: no English page is built
        const zh = sourceStrings(kind, source);
        const en = (JSON.parse(readFileSync(`data/en/${kind}/${id}.json`, 'utf8')) as { text: string[] }).text;
        return zh.flatMap((s, i) => {
          const missing = lost(s, en[i]!);
          return missing.length ? [`${id} #${i + 1} [${missing.join(' ')}] ${en[i]}`] : [];
        });
      });
      expect(problems).toEqual([]);
    });
  }

  it('contains no Chinese', () => {
    for (const kind of KINDS) {
      for (const f of readdirSync(`data/en/${kind}`)) {
        expect(readFileSync(`data/en/${kind}/${f}`, 'utf8'), `${kind}/${f}`).not.toMatch(/\p{Script=Han}/u);
      }
    }
  });

  it('keeps law-change notices recognisable', () => {
    for (const { id, source } of items('subsidies')) {
      const english = toEnglish('subsidies', id, source);
      if (!english) continue;
      expect(english.eligibility.manualChecks.filter(isLawChangeNotice).length, id)
        .toBe(source.eligibility.manualChecks.filter(isLawChangeNotice).length);
    }
  });

  it('drops a translation when the Chinese text changes', () => {
    const { id, source } = items('subsidies').find((x) => toEnglish('subsidies', x.id, x.source))!;
    expect(toEnglish('subsidies', id, source)).not.toBeNull();
    expect(toEnglish('subsidies', id, { ...source, summary: `${source.summary}改` })).toBeNull();
  });
});
