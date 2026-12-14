import { describe, expect, it } from 'vitest';
import { evaluate, type Profile } from '../src/lib/eligibility';
import { eligibilitySchema } from '../src/lib/schema';

const everyoneUnknown: Profile = {
  age: null, county: null, status: null, childCount: null, isRenting: null, incomeBand: null,
};
const person = (over: Partial<Profile> = {}): Profile => ({
  age: 30, county: '臺北市', status: 'worker', childCount: 0, isRenting: false, incomeBand: 'general',
  ...over,
});
const rule = (r: Record<string, unknown>) => eligibilitySchema.parse(r);

describe('evaluate: no criteria', () => {
  it('is likely for everyone when nothing is required', () => {
    expect(evaluate(rule({}), person()).verdict).toBe('likely');
    expect(evaluate(rule({}), everyoneUnknown).verdict).toBe('likely');
  });
});

describe('evaluate: age boundaries', () => {
  const senior = rule({ minAge: 65 });
  it('rejects 64, accepts 65', () => {
    expect(evaluate(senior, person({ age: 64 })).verdict).toBe('no');
    expect(evaluate(senior, person({ age: 65 })).verdict).toBe('likely');
  });
  const youth = rule({ maxAge: 18 });
  it('accepts 18, rejects 19', () => {
    expect(evaluate(youth, person({ age: 18 })).verdict).toBe('likely');
    expect(evaluate(youth, person({ age: 19 })).verdict).toBe('no');
  });
  it('asks for the age when it is unknown', () => {
    const r = evaluate(senior, person({ age: null }));
    expect(r.verdict).toBe('verify');
    expect(r.reasons.join()).toContain('年齡');
  });
});

describe('evaluate: county', () => {
  const taipei = rule({ counties: ['臺北市', '新北市'] });
  it('accepts listed counties and rejects others', () => {
    expect(evaluate(taipei, person({ county: '新北市' })).verdict).toBe('likely');
    expect(evaluate(taipei, person({ county: '高雄市' })).verdict).toBe('no');
  });
  it('treats an unknown county as verify', () => {
    expect(evaluate(taipei, person({ county: null })).verdict).toBe('verify');
  });
});

describe('evaluate: status, children, renting, income', () => {
  it('checks status', () => {
    const r = rule({ statuses: ['student'] });
    expect(evaluate(r, person({ status: 'student' })).verdict).toBe('likely');
    expect(evaluate(r, person({ status: 'worker' })).verdict).toBe('no');
  });
  it('requires at least one child', () => {
    const r = rule({ requiresChildren: true });
    expect(evaluate(r, person({ childCount: 0 })).verdict).toBe('no');
    expect(evaluate(r, person({ childCount: 1 })).verdict).toBe('likely');
    expect(evaluate(r, person({ childCount: null })).verdict).toBe('verify');
  });
  it('requires renting', () => {
    const r = rule({ requiresRenting: true });
    expect(evaluate(r, person({ isRenting: false })).verdict).toBe('no');
    expect(evaluate(r, person({ isRenting: true })).verdict).toBe('likely');
    expect(evaluate(r, person({ isRenting: null })).verdict).toBe('verify');
  });
  it('checks income band', () => {
    const r = rule({ incomeBands: ['low', 'midlow'] });
    expect(evaluate(r, person({ incomeBand: 'midlow' })).verdict).toBe('likely');
    expect(evaluate(r, person({ incomeBand: 'general' })).verdict).toBe('no');
  });
});

describe('evaluate: precedence and manual checks', () => {
  it('a definite failure beats an unknown answer', () => {
    const r = rule({ minAge: 65, counties: ['臺北市'] });
    const out = evaluate(r, person({ age: 40, county: null }));
    expect(out.verdict).toBe('no');
    expect(out.reasons.join()).toContain('65');
  });
  it('manual checks keep a passing rule likely, and are listed for the user to confirm', () => {
    const r = rule({ minAge: 20, manualChecks: ['需無自有住宅'] });
    const out = evaluate(r, person({ age: 30 }));
    expect(out.verdict).toBe('likely');
    expect(out.reasons).toContain('需無自有住宅');
  });
  it('manual checks never hide a definite failure', () => {
    const r = rule({ minAge: 65, manualChecks: ['需無自有住宅'] });
    expect(evaluate(r, person({ age: 30 })).verdict).toBe('no');
  });
  it('an unanswered question still means verify, and manual checks are listed too', () => {
    const r = rule({ minAge: 20, manualChecks: ['需無自有住宅'] });
    const out = evaluate(r, person({ age: null }));
    expect(out.verdict).toBe('verify');
    expect(out.reasons.join()).toContain('年齡');
    expect(out.reasons).toContain('需無自有住宅');
  });
  it('with only manual checks and nothing machine-checkable, the answer is verify, not likely', () => {
    const r = rule({ manualChecks: ['須為 115 年 1 月 1 日以後生產'] });
    expect(evaluate(r, person()).verdict).toBe('verify');
    expect(evaluate(r, everyoneUnknown).verdict).toBe('verify');
  });
  it('lists every unanswered question', () => {
    const r = rule({ minAge: 20, counties: ['臺北市'] });
    const out = evaluate(r, everyoneUnknown);
    expect(out.verdict).toBe('verify');
    expect(out.reasons).toHaveLength(2);
  });
});

describe('confirmRequired', () => {
  const profile = { age: 30, county: null, status: null, childCount: null, isRenting: null, incomeBand: null };

  it('never answers likely when the fields are only necessary conditions', () => {
    const r = evaluate({ minAge: 19, confirmRequired: true, manualChecks: ['看公告'] }, profile);
    expect(r).toEqual({ verdict: 'verify', reasons: ['看公告'] });
  });

  it('still answers no when a necessary condition fails', () => {
    expect(evaluate({ minAge: 55, confirmRequired: true, manualChecks: ['看公告'] }, profile).verdict).toBe('no');
  });
});
