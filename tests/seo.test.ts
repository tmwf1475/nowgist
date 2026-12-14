import { describe, expect, it } from 'vitest';
import { loadSubsidies } from '../src/lib/load';
import { subsidySchema } from '../src/lib/schema';
import {
  AGE_QUOTE_PREFIX, AGE_SENTENCE_SUPPRESSED, DESCRIPTION_MAX_CHARS, NO_ELIGIBILITY_TEXT, SEARCH_NAMES, TITLE_MAX_WIDTH,
  ageSentenceSuppressed, displayWidth, eligibilitySentences, incomeSentenceAllowed, lawChangeNotices,
  sourceLinkLabel, subsidyDescription, subsidyTitle, subsidyTitles,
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

  it('when the agency does not disambiguate, falls back to the full name, then the id', () => {
    const names = { a: '同名', b: '同名', c: '同名', d: '同名' };
    const titles = subsidyTitles([
      { id: 'a', name: '甲補助', agency: '同機關' },
      { id: 'b', name: '乙補助', agency: '同機關' },
    ], names);
    expect(titles.get('a')).toBe('甲補助｜誰能領、領多少、怎麼申請 | NowGist');
    expect(titles.get('b')).toBe('乙補助｜誰能領、領多少、怎麼申請 | NowGist');
    const byId2 = subsidyTitles([
      { id: 'c', name: '丙補助', agency: '同機關' },
      { id: 'd', name: '丙補助', agency: '同機關' },
    ], names);
    expect(byId2.get('c')).toBe('同名（c）｜誰能領、領多少、怎麼申請 | NowGist');
    expect(byId2.get('d')).toBe('同名（d）｜誰能領、領多少、怎麼申請 | NowGist');
  });

  it('throws only if titles still collide after every fallback', () => {
    expect(() => subsidyTitles([
      { id: 'e', name: '同', agency: '同' },
      { id: 'e', name: '同', agency: '同' },
    ])).toThrow(/duplicate subsidy titles/);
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

  it('treats ； as a clause mark: never ends on a dangling ；', () => {
    const summary = `${'甲'.repeat(60)}；${'乙'.repeat(40)}，${'丙'.repeat(20)}。`;
    expect(subsidyDescription({ summary })).toBe(`${'甲'.repeat(60)}；${'乙'.repeat(40)}…`);
    const taoyuan = subsidyDescription(byId.get('taoyuan-birth-subsidy')!);
    expect(taoyuan.endsWith('；')).toBe(false);
    expect(taoyuan.endsWith('…') || taoyuan.endsWith('。')).toBe(true);
  });

  it('real data: every description is a prefix of the summary within the limit', () => {
    for (const s of real) {
      const d = subsidyDescription(s);
      expect([...d].length, s.id).toBeLessThanOrEqual(DESCRIPTION_MAX_CHARS);
      expect(s.summary.startsWith(d.replace(/…$/, '')), s.id).toBe(true);
      expect(d.length, s.id).toBeGreaterThan(20);
      expect(d, s.id).not.toMatch(/[；，、：]$/);
    }
  });
});

const AGE_SENTENCE = /^(年滿|未滿) \d+ 歲/;

describe('eligibilitySentences', () => {
  const sub = (eligibility: Record<string, unknown>, evidence: { field: string; quote: string }[] = [], id = 'sample-x') =>
    subsidySchema.parse(makeSubsidy({ id, eligibility, evidence, status: 'needs-review' }));

  it('age only: 年滿 X 歲 / 未滿 maxAge+1 歲 (same meaning as the checker: age <= maxAge)', () => {
    expect(eligibilitySentences(sub({ minAge: 65 }))).toEqual(['年滿 65 歲']);
    expect(eligibilitySentences(sub({ maxAge: 64 }))).toEqual(['未滿 65 歲']);
    expect(eligibilitySentences(sub({ minAge: 16, maxAge: 64 }))).toEqual(['年滿 16 歲、未滿 65 歲']);
  });

  it('suppresses the age sentence when an age quote uses 或, 出生 or a year-end date', () => {
    for (const quote of ['年滿六十五歲或原住民年滿五十五歲', '凡於93年1月1日至102年12月31日出生', '計算至當年 12 月 31 日', '至當年十二月三十一日止', '中華民國國民在國內設有戶籍，且符合下列規定之一：（一）已成年']) {
      const s = sub({ minAge: 65, manualChecks: ['看公告'] }, [{ field: 'minAge', quote }]);
      expect(ageSentenceSuppressed(s), quote).toBe(true);
      expect(eligibilitySentences(s), quote).toEqual([`年齡條件（官方原文）：「${quote}」`, '須自行確認：看公告']);
    }
    const plain = sub({ minAge: 65 }, [{ field: 'minAge', quote: '年滿六十五歲' }]);
    expect(eligibilitySentences(plain)).toEqual(['年滿 65 歲']);
    // other fields' quotes do not matter
    expect(eligibilitySentences(sub({ minAge: 65 }, [{ field: 'amount', quote: '出生後一年內' }]))).toEqual(['年滿 65 歲']);
  });

  it('suppressed age: shows the verbatim age quotes, de-duplicated, or nothing without a quote', () => {
    const same = '13-22歲:凡於93年1月1日至102年12月31日出生';
    expect(eligibilitySentences(sub({ minAge: 12, maxAge: 22 }, [{ field: 'minAge', quote: same }, { field: 'maxAge', quote: same }])))
      .toEqual([`年齡條件（官方原文）：「${same}」`]);
    expect(eligibilitySentences(sub({ minAge: 55, maxAge: 64 }, [{ field: 'minAge', quote: '年滿55歲或領有證明' }, { field: 'maxAge', quote: '至年滿65歲前一個月為止' }])))
      .toEqual(['年齡條件（官方原文）：「年滿55歲或領有證明」', '年齡條件（官方原文）：「至年滿65歲前一個月為止」']);
    // suppressed by the explicit set (no unsafe words in the quote)
    const bySet = sub({ minAge: 19 }, [{ field: 'minAge', quote: '65歲(含)以上長者、19-64歲高風險對象' }], 'public-pneumococcal-vaccine-adult');
    expect(eligibilitySentences(bySet)).toEqual(['年齡條件（官方原文）：「65歲(含)以上長者、19-64歲高風險對象」']);
    // suppressed by the set but no age quote: nothing is added
    expect(eligibilitySentences(sub({ minAge: 19 }, [], 'public-pneumococcal-vaccine-adult'))).toEqual([]);
  });

  it('real data: every subsidy with a suppressed age sentence still shows age info (the verbatim quote)', () => {
    const suppressed = real.filter((s) => (s.eligibility.minAge !== undefined || s.eligibility.maxAge !== undefined) && ageSentenceSuppressed(s));
    expect(suppressed.map((s) => s.id)).toEqual(expect.arrayContaining([...AGE_SENTENCE_SUPPRESSED]));
    for (const s of suppressed) {
      const quoteLines = eligibilitySentences(s).filter((x) => x.startsWith(AGE_QUOTE_PREFIX));
      expect(quoteLines.length, s.id).toBeGreaterThan(0);
      for (const line of quoteLines) {
        const quote = line.slice(AGE_QUOTE_PREFIX.length + 1, -1);
        expect(s.evidence.some((e) => (e.field === 'minAge' || e.field === 'maxAge') && e.quote === quote), s.id).toBe(true);
      }
    }
  });

  it('explicit AGE_SENTENCE_SUPPRESSED ids exist and render no age sentence', () => {
    expect(AGE_SENTENCE_SUPPRESSED.size).toBeGreaterThan(0);
    for (const id of AGE_SENTENCE_SUPPRESSED) {
      const s = byId.get(id);
      expect(s, id).toBeDefined();
      expect(eligibilitySentences(s!).some((x) => AGE_SENTENCE.test(x)), id).toBe(false);
    }
    for (const id of ['culture-coin-2026', 'kaohsiung-chongyang-respect-elder-gift', 'public-pneumococcal-vaccine-adult', 'self-purchase-housing-loan-interest-subsidy']) {
      expect(ageSentenceSuppressed(byId.get(id)!), id).toBe(true);
    }
  });

  it('counties use the stored list; statuses are never shown', () => {
    expect(eligibilitySentences(sub({ counties: ['臺北市', '新北市'] }))).toEqual(['適用縣市：臺北市、新北市']);
    expect(eligibilitySentences(sub({ statuses: ['student', 'jobseeker'] }))).toEqual([]);
    for (const s of real) expect(eligibilitySentences(s).join(''), s.id).not.toContain('適用身分');
  });

  it('income bands only when an incomeBands quote names every band', () => {
    const both = sub({ incomeBands: ['low', 'midlow'] }, [{ field: 'incomeBands', quote: '本市列冊低收入戶或中低收入戶' }]);
    expect(eligibilitySentences(both)).toEqual(['適用所得級距：低收入戶、中低收入戶']);
    const lowOnlyQuote = sub({ incomeBands: ['low', 'midlow'] }, [{ field: 'incomeBands', quote: '低收入戶參加全民健康保險之保險費' }]);
    expect(incomeSentenceAllowed(lowOnlyQuote)).toBe(false);
    const midlowOnly = sub({ incomeBands: ['low'] }, [{ field: 'incomeBands', quote: '中低收入戶之家庭成員' }]);
    expect(incomeSentenceAllowed(midlowOnly)).toBe(false);
    const notAHousehold = sub({ incomeBands: ['midlow'] }, [{ field: 'incomeBands', quote: '符合中低收入老人生活津貼發給辦法第二條規定' }]);
    expect(eligibilitySentences(notAHousehold)).toEqual([]);
    expect(eligibilitySentences(sub({ incomeBands: ['low'] }))).toEqual([]);
    expect(incomeSentenceAllowed(byId.get('tainan-midlow-elder-hospital-caregiver-subsidy')!)).toBe(false);
  });

  it('children and renting only when required', () => {
    expect(eligibilitySentences(sub({ requiresChildren: true, requiresRenting: true }))).toEqual(['需有子女', '需為租屋者']);
    expect(eligibilitySentences(sub({ requiresChildren: false, requiresRenting: false }))).toEqual([]);
  });

  it('manual checks verbatim, after the structured fields; law-change notices are kept apart', () => {
    const s = sub({ minAge: 20, counties: ['臺北市'], manualChecks: ['需無自有住宅', '【預告・尚未施行】修法說明', '每年公告受理期間'] });
    expect(eligibilitySentences(s)).toEqual([
      '年滿 20 歲', '適用縣市：臺北市', '須自行確認：需無自有住宅', '須自行確認：每年公告受理期間',
    ]);
    expect(lawChangeNotices(s)).toEqual(['【預告・尚未施行】修法說明']);
    expect(lawChangeNotices(byId.get('unemployment-benefit')!).length).toBeGreaterThan(0);
  });

  it('nothing known: empty list (the page then shows the fallback text), never 全國適用', () => {
    expect(eligibilitySentences(sub({}))).toEqual([]);
    expect(NO_ELIGIBILITY_TEXT).toBe('資格條件請見官方公告（待確認）');
    for (const s of real) {
      const generated = eligibilitySentences({ ...s, eligibility: { ...s.eligibility, manualChecks: [] } }).join('');
      expect(generated, s.id).not.toMatch(/全國|不限縣市|未限定/);
    }
  });

  it('real data: every non-notice manual check appears verbatim, notices never do', () => {
    for (const s of real) {
      const out = eligibilitySentences(s);
      for (const m of s.eligibility.manualChecks) {
        if (m.startsWith('【')) expect(out.join(''), s.id).not.toContain(m);
        else expect(out, s.id).toContain(`須自行確認：${m}`);
      }
    }
  });
});

describe('sourceLinkLabel', () => {
  it('labels law-database links 法規原文 and others 相關連結', () => {
    expect(sourceLinkLabel('https://law.moj.gov.tw/LawClass/LawAll.aspx?pcode=D0050068')).toBe('法規原文');
    expect(sourceLinkLabel('https://outlaw.kcg.gov.tw/LawContent.aspx?id=GL000578')).toBe('法規原文');
    expect(sourceLinkLabel('https://law01.tainan.gov.tw/x')).toBe('法規原文');
    expect(sourceLinkLabel('https://laws.gov.taipei/x')).toBe('法規原文');
    expect(sourceLinkLabel('https://web.law.ntpc.gov.tw/x')).toBe('法規原文');
    expect(sourceLinkLabel('https://www.bli.gov.tw/0004856.html')).toBe('相關連結');
    expect(sourceLinkLabel('https://thd.taichung.gov.tw/media/1.pdf')).toBe('相關連結');
  });
});
