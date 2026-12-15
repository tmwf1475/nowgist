import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceStrings, toEnglish, type ContentKind } from '../src/lib/en-content';
import { lost } from '../src/lib/numbers';
import { isLawChangeNotice } from '../src/lib/seo';
import { quoteEn } from '../src/lib/quote-en';
import { quoteLang } from '../src/lib/quote-lang';
import { RULES as MATERNITY, INFO } from '../src/lib/maternity';
import { RULES as UNEMPLOYMENT } from '../src/lib/unemployment';
import { PING_SOURCE, REGISTRATION_SOURCE } from '../src/lib/area';
import { zh as STRINGS } from '../src/lib/i18n/zh';

const KINDS: ContentKind[] = ['guides', 'subsidies', 'plans'];
const read = (kind: ContentKind, file: string) => JSON.parse(readFileSync(`data/${kind}/${file}`, 'utf8'));
const items = (kind: ContentKind) => readdirSync(`data/${kind}`).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), source: read(kind, f) }));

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

/** Every official quote a page can show: the data files plus the ones the calculators carry. */
function allQuotes(): string[] {
  const out: string[] = [];
  const walk = (o: unknown, key = '') => {
    if (typeof o === 'string') { if (/quotes?$/i.test(key) || /Quote[MP]?$/.test(key)) out.push(o); return; }
    if (Array.isArray(o)) o.forEach((v) => walk(v, key));
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walk(v, k);
  };
  for (const kind of KINDS) for (const { source } of items(kind)) walk(source);
  walk([MATERNITY, INFO, UNEMPLOYMENT, PING_SOURCE, REGISTRATION_SOURCE, STRINGS]);
  return [...new Set(out)].filter((q) => quoteLang(q) !== undefined);
}

describe('English quotes', () => {
  it('has an English reading for every official quote', () => {
    expect(allQuotes().filter((q) => !quoteEn(q))).toEqual([]);
  });
  it('keeps every number of the quote', () => {
    const problems = allQuotes().flatMap((q) => {
      const en = quoteEn(q);
      const missing = en ? lost(q, en) : [];
      return missing.length ? [`[${missing.join(' ')}] ${q} => ${en}`] : [];
    });
    expect(problems).toEqual([]);
  });
});
