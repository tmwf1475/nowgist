import { describe, expect, it } from 'vitest';
import { subsidySchema } from '../src/lib/schema';
import { makeSubsidy } from './helpers';

const messages = (input: unknown) => {
  const r = subsidySchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => i.message);
};

describe('subsidySchema', () => {
  it('accepts a complete valid subsidy', () => {
    expect(subsidySchema.safeParse(makeSubsidy()).success).toBe(true);
  });

  it('rejects an id that is not a lowercase slug', () => {
    expect(subsidySchema.safeParse(makeSubsidy({ id: 'Bad_ID' })).success).toBe(false);
  });

  it('rejects dates not in YYYY-MM-DD', () => {
    expect(subsidySchema.safeParse(makeSubsidy({ deadline: '2026/12/31' })).success).toBe(false);
    expect(subsidySchema.safeParse(makeSubsidy({ lastVerified: '12-01-2026' })).success).toBe(false);
  });

  it('rejects a county that does not exist', () => {
    const bad = makeSubsidy({ eligibility: { counties: ['火星市'] } });
    expect(subsidySchema.safeParse(bad).success).toBe(false);
  });

  it('requires evidence for the amount', () => {
    const bad = makeSubsidy({
      evidence: makeSubsidy().evidence.filter((e) => e.field !== 'amount'),
    });
    expect(messages(bad).join()).toContain('amount');
  });

  it('requires deadline evidence only when a deadline exists', () => {
    const noDeadlineEvidence = makeSubsidy().evidence.filter((e) => e.field !== 'deadline');
    expect(messages(makeSubsidy({ evidence: noDeadlineEvidence })).join()).toContain('deadline');
    expect(
      subsidySchema.safeParse(makeSubsidy({ deadline: null, evidence: noDeadlineEvidence })).success,
    ).toBe(true);
  });

  it('requires evidence for every eligibility criterion that is set', () => {
    const noAge = makeSubsidy().evidence.filter((e) => e.field !== 'minAge');
    expect(messages(makeSubsidy({ evidence: noAge })).join()).toContain('minAge');
  });

  it('rejects minAge greater than maxAge', () => {
    const bad = makeSubsidy({
      eligibility: { minAge: 70, maxAge: 60 },
      evidence: [
        { field: 'amount', quote: '每月最高補助三千元' },
        { field: 'deadline', quote: '受理至十二月三十一日' },
        { field: 'minAge', quote: '年滿七十歲' },
        { field: 'maxAge', quote: '未滿六十歲' },
      ],
    });
    expect(messages(bad).join()).toContain('minAge');
  });

  it('lets needs-review entries skip the evidence requirement', () => {
    const draft = makeSubsidy({ status: 'needs-review', evidence: [], amount: '待確認' });
    expect(subsidySchema.safeParse(draft).success).toBe(true);
  });

  it('defaults manualChecks to an empty list', () => {
    const r = subsidySchema.parse(makeSubsidy({ eligibility: { minAge: 20 } }));
    expect(r.eligibility.manualChecks).toEqual([]);
  });

  it('rejects non-http(s) sourceUrl values', () => {
    for (const bad of ['javascript:alert(1)', 'data:text/html,hi', 'file:///etc/passwd', 'ftp://example.com/x']) {
      const m = messages(makeSubsidy({ sourceUrl: bad }));
      expect(m.length, bad).toBeGreaterThan(0);
      expect(m.join(), bad).toContain('sourceUrl');
    }
  });

  it('accepts http and https sourceUrl values', () => {
    for (const ok of ['https://example.com/x', 'http://example.com/x']) {
      expect(subsidySchema.safeParse(makeSubsidy({ sourceUrl: ok })).success, ok).toBe(true);
    }
  });

  it('rejects empty restriction arrays but allows omitting them', () => {
    for (const field of ['counties', 'statuses', 'incomeBands']) {
      const m = messages(makeSubsidy({ eligibility: { [field]: [] } }));
      expect(m.length, field).toBeGreaterThan(0);
      expect(m.join(), field).toContain(field);
    }
    expect(subsidySchema.safeParse(makeSubsidy({ eligibility: { minAge: 20 } })).success).toBe(true);
  });
});

describe('subsidySchema real calendar dates', () => {
  for (const field of ['deadline', 'lastVerified'] as const) {
    for (const bad of ['2026-13-45', '2026-31-12', '2026-02-30', '2026-00-10']) {
      it(`rejects ${field} ${bad}`, () => {
        const r = subsidySchema.safeParse(makeSubsidy({ [field]: bad }));
        expect(r.success).toBe(false);
        if (!r.success) {
          expect(r.error.issues.some((i) => i.path.includes(field) && /real calendar date/.test(i.message))).toBe(true);
        }
      });
    }
    it(`accepts ${field} leap day and year end`, () => {
      expect(subsidySchema.safeParse(makeSubsidy({ [field]: '2028-02-29' })).success).toBe(true);
      expect(subsidySchema.safeParse(makeSubsidy({ [field]: '2026-12-31' })).success).toBe(true);
    });
  }
  it('still accepts a null deadline', () => {
    expect(subsidySchema.safeParse(makeSubsidy({ deadline: null })).success).toBe(true);
  });
});
