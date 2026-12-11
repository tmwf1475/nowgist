import { describe, expect, it } from 'vitest';
import { loadSubsidies } from '../src/lib/load';
import { subsidySchema } from '../src/lib/schema';
import {
  DESCRIPTION_MAX_CHARS, NO_ELIGIBILITY_TEXT, SEARCH_NAMES, TITLE_MAX_WIDTH,
  displayWidth, eligibilitySentences, subsidyDescription, subsidyTitle, subsidyTitles,
} from '../src/lib/seo';
import { makeSubsidy } from './helpers';

const real = loadSubsidies('data/subsidies', '2026-12-10');
const byId = new Map(real.map((s) => [s.id, s]));

/**
 * Search names that are the standard common name of exactly the same benefit, but whose words are
 * not all in the subsidy's own name, summary or agency.
 */
const COMMON_NAME_ALLOWLIST = new Set([
  'long-term-care-services', // 長照服務: the everyday name of 長期照顧服務 (the name itself says 長照).
]);

function hanRuns(text: string): string[] {
  return text.match(/\p{Script=Han}+/gu) ?? [];
}

function missingGrams(searchName: string, haystack: string): string[] {
  const missing: string[] = [];
  for (const run of hanRuns(searchName)) {
    const chars = [...run];
    if (chars.length <= 3) {
      if (!haystack.includes(run)) missing.push(run);
      continue;
    }
    for (let i = 0; i + 1 < chars.length; i += 1) {
      const gram = chars[i] + chars[i + 1];
      if (!haystack.includes(gram)) missing.push(gram);
    }
  }
  return missing;
}

describe('SEARCH_NAMES', () => {
  it('covers at least 30 subsidies, all of which exist in the data', () => {
    expect(Object.keys(SEARCH_NAMES).length).toBeGreaterThanOrEqual(30);
    for (const id of Object.keys(SEARCH_NAMES)) expect(byId.has(id), id).toBe(true);
  });

  it('uses only words from the subsidy name, summary or agency (or an allowlisted common name)', () => {
    for (const [id, searchName] of Object.entries(SEARCH_NAMES)) {
      const s = byId.get(id)!;
      const missing = missingGrams(searchName, `${s.name}${s.summary}${s.agency}`);
      if (COMMON_NAME_ALLOWLIST.has(id)) expect(missing.length, `${id} is allowlisted but needs no allowlist`).toBeGreaterThan(0);
      else expect(missing, `${id}: ${searchName}`).toEqual([]);
    }
  });

  it('never contains a number, amount, year or deadline', () => {
    for (const [id, searchName] of Object.entries(SEARCH_NAMES)) {
      expect(searchName, id).not.toMatch(/[0-9０-９]/);
      expect(searchName, id).not.toMatch(/[一二三四五六七八九十百千萬億]+\s*(元|年|歲|月|日|點|倍)/);
      expect(searchName, id).not.toMatch(/年度|截止|期限/);
    }
  });

  it('the gram check rejects a name for a different benefit', () => {
    expect(missingGrams('育兒津貼', '托育補助（未滿 2 歲）')).not.toEqual([]);
    expect(missingGrams('公費 HPV 疫苗', '國中生公費 HPV 疫苗')).toEqual([]);
  });
});

describe('displayWidth', () => {
  it('counts CJK and full-width characters as 2 and others as 1', () => {
    expect(displayWidth('ab')).toBe(2);
    expect(displayWidth('租金')).toBe(4);
    expect(displayWidth('｜、（')).toBe(6);
    expect(displayWidth(' | NowGist')).toBe(10);
  });
});

describe('subsidyTitle', () => {
  it('uses the search name with the long suffix', () => {
    expect(subsidyTitle({ id: 'childcare-allowance-under-2', name: '育兒津貼（未滿 2 歲）', agency: 'x' }))
      .toBe('育兒津貼｜誰能領、領多少、怎麼申請 | NowGist');
  });

  it('falls back to the subsidy name and marks expired subsidies', () => {
    expect(subsidyTitle({ id: 'no-alias', name: '範例補助', agency: 'x' })).toBe('範例補助｜誰能領、領多少、怎麼申請 | NowGist');
    expect(subsidyTitle({ id: 'no-alias', name: '範例補助', agency: 'x', expired: true }))
      .toBe('範例補助（已截止）｜誰能領、領多少、怎麼申請 | NowGist');
  });

  it('shortens the suffix, then drops it, when the title gets too wide', () => {
    const mid = '長'.repeat(40); // 80 + 26 + 10 = 116 fits
    expect(subsidyTitle({ id: 'x', name: mid, agency: 'x' })).toBe(`${mid}｜誰能領、領多少、怎麼申請 | NowGist`);
    const longer = '長'.repeat(45); // 90 + 26 + 10 = 126 too wide; 90 + 18 + 10 = 118 fits
    expect(subsidyTitle({ id: 'x', name: longer, agency: 'x' })).toBe(`${longer}｜資格、金額、申請 | NowGist`);
    const longest = '長'.repeat(52); // 104 + 18 + 10 = 132 too wide
    expect(subsidyTitle({ id: 'x', name: longest, agency: 'x' })).toBe(`${longest} | NowGist`);
  });

  it('adds the agency only to titles that would collide', () => {
    const titles = subsidyTitles([
      { id: 'a', name: '同名補助', agency: '甲機關' },
      { id: 'b', name: '同名補助', agency: '乙機關' },
      { id: 'c', name: '別的補助', agency: '甲機關' },
    ]);
    expect(titles.get('a')).toBe('同名補助（甲機關）｜誰能領、領多少、怎麼申請 | NowGist');
    expect(titles.get('b')).toBe('同名補助（乙機關）｜誰能領、領多少、怎麼申請 | NowGist');
    expect(titles.get('c')).toBe('別的補助｜誰能領、領多少、怎麼申請 | NowGist');
  });

  it('real data: titles are unique and follow the width rule', () => {
    const titles = subsidyTitles(real);
    expect(new Set(titles.values()).size).toBe(real.length);
    for (const s of real) {
      const t = titles.get(s.id)!;
      expect(t.endsWith(' | NowGist'), t).toBe(true);
      const short = t === `${SEARCH_NAMES[s.id] ?? s.name}${s.expired ? '（已截止）' : ''} | NowGist`;
      expect(displayWidth(t) <= TITLE_MAX_WIDTH || short, t).toBe(true);
    }
  });
});

describe('subsidyDescription', () => {
  it('returns a short summary unchanged', () => {
    expect(subsidyDescription({ summary: '這是測試用的範例補助摘要。' })).toBe('這是測試用的範例補助摘要。');
  });

  it('cuts a long summary at the last sentence end within the limit', () => {
    const summary = `${'甲'.repeat(60)}。${'乙'.repeat(60)}。`;
    expect(subsidyDescription({ summary })).toBe(`${'甲'.repeat(60)}。`);
  });

  it('falls back to the last clause boundary and marks the cut', () => {
    const summary = `${'甲'.repeat(80)}，${'乙'.repeat(60)}。`;
    expect(subsidyDescription({ summary })).toBe(`${'甲'.repeat(80)}…`);
  });

  it('real data: every description is a prefix of the summary within the limit', () => {
    for (const s of real) {
      const d = subsidyDescription(s);
      expect([...d].length, s.id).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
      expect(s.summary.startsWith(d.replace(/…$/, '')), s.id).toBe(true);
      expect(d.length, s.id).toBeGreaterThan(20);
    }
  });
});

describe('eligibilitySentences', () => {
  const sub = (eligibility: Record<string, unknown>) => subsidySchema.parse(makeSubsidy({ eligibility, status: 'needs-review' }));

  it('age only', () => {
    expect(eligibilitySentences(sub({ minAge: 65 }))).toEqual(['年齡需滿 65 歲']);
    expect(eligibilitySentences(sub({ maxAge: 64 }))).toEqual(['年齡需在 64 歲以下']);
    expect(eligibilitySentences(sub({ minAge: 18, maxAge: 45 }))).toEqual(['年齡需滿 18 歲、且在 45 歲以下']);
  });

  it('counties, statuses and income bands use the site labels', () => {
    expect(eligibilitySentences(sub({ counties: ['臺北市', '新北市'] }))).toEqual(['適用縣市：臺北市、新北市']);
    expect(eligibilitySentences(sub({ statuses: ['student', 'jobseeker'] }))).toEqual(['適用身分：學生、待業中']);
    expect(eligibilitySentences(sub({ incomeBands: ['low', 'midlow'] }))).toEqual(['適用所得級距：低收入戶、中低收入戶']);
  });

  it('children and renting only when required', () => {
    expect(eligibilitySentences(sub({ requiresChildren: true, requiresRenting: true }))).toEqual(['需有子女', '需為租屋者']);
    expect(eligibilitySentences(sub({ requiresChildren: false, requiresRenting: false }))).toEqual([]);
  });

  it('manual checks verbatim, after the structured fields', () => {
    expect(eligibilitySentences(sub({ minAge: 20, counties: ['臺北市'], manualChecks: ['需無自有住宅', '每年公告受理期間'] }))).toEqual([
      '年齡需滿 20 歲', '適用縣市：臺北市', '須自行確認：需無自有住宅', '須自行確認：每年公告受理期間',
    ]);
  });

  it('nothing known: empty list (the page then shows the fallback text), never 全國適用', () => {
    expect(eligibilitySentences(sub({}))).toEqual([]);
    expect(NO_ELIGIBILITY_TEXT).toBe('資格條件請見官方公告（待確認）');
    for (const s of real) {
      const generated = eligibilitySentences({ eligibility: { ...s.eligibility, manualChecks: [] } }).join('');
      expect(generated, s.id).not.toMatch(/全國|不限縣市|未限定/);
    }
  });

  it('real data: one sentence per manual check, quoted verbatim', () => {
    for (const s of real) {
      const out = eligibilitySentences(s);
      for (const m of s.eligibility.manualChecks) expect(out, s.id).toContain(`須自行確認：${m}`);
    }
  });
});
