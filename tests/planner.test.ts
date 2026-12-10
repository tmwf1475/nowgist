import { describe, expect, it } from 'vitest';
import { planSchema, type Plan } from '../src/lib/plan-schema';
import { buildTimeline, ruleText, stepApplies, type Answers, type Timeline } from '../src/lib/planner';
import { makePlan } from './helpers';

const TODAY = '2027-03-01';
const plan: Plan = planSchema.parse(makePlan());
const items = (t: Timeline) => t.phases.flatMap((p) => p.items);
const get = (t: Timeline, id: string) => items(t).find((i) => i.step.id === id);

describe('ruleText', () => {
  const t = (anchor: 'dueDate' | 'birthDate', amount: number, unit: 'days' | 'weeks' | 'months', direction: 'before' | 'after', bound: 'deadline' | 'opens') =>
    ruleText({ kind: 'dated', anchor, offset: { amount, unit, direction }, bound });
  it('describes each combination in words', () => {
    expect(t('birthDate', 60, 'days', 'after', 'deadline')).toBe('出生日後60天內');
    expect(t('birthDate', 6, 'months', 'after', 'deadline')).toBe('出生日後6個月內');
    expect(t('birthDate', 0, 'days', 'after', 'opens')).toBe('出生日當日起');
    expect(t('birthDate', 2, 'weeks', 'after', 'opens')).toBe('出生日後2週起');
    expect(t('dueDate', 30, 'days', 'before', 'deadline')).toBe('預產期前30天須完成');
    expect(t('dueDate', 10, 'days', 'before', 'opens')).toBe('預產期前10天起可開始');
  });
});

describe('stepApplies', () => {
  const step = plan.steps.find((s) => s.id === 'maternity-grant')!;
  it('matches when the answer is missing or listed, not when it differs', () => {
    expect(stepApplies(step, { role: 'mother' })).toBe(true);
    expect(stepApplies(step, { role: 'mother', insurance: 'labor' })).toBe(true);
    expect(stepApplies(step, { role: 'mother', insurance: 'civil' })).toBe(false);
  });
  it('always applies a step without filters', () => {
    expect(stepApplies(plan.steps.find((s) => s.id === 'register-birth')!, { role: 'father' })).toBe(true);
  });
});

describe('buildTimeline: due-date mode, mother', () => {
  const a: Answers = { role: 'mother', dueDate: '2027-06-15' };
  const tl = buildTimeline(plan, a, TODAY);

  it('keeps the plan phase order and the applicable steps', () => {
    expect(tl.phases.map((p) => p.id)).toEqual(['pregnancy', 'first-60-days', 'first-year']);
    expect(tl.total).toBe(4);
    expect(items(tl).map((i) => i.step.id)).toEqual(['prepare-leave', 'register-birth', 'maternity-grant', 'county-grant']);
  });
  it('computes dates from the due date, marking birth-anchored ones as estimated', () => {
    expect(get(tl, 'prepare-leave')).toMatchObject({ date: '2027-05-16', estimated: false, status: 'upcoming', rule: '預產期前30天須完成' });
    expect(get(tl, 'register-birth')).toMatchObject({ date: '2027-08-14', estimated: true, status: 'upcoming' });
    expect(get(tl, 'maternity-grant')).toMatchObject({ date: '2027-12-15', estimated: true });
  });
  it('shows a step without timing as undated with no rule, sorted last in its phase', () => {
    expect(get(tl, 'county-grant')).toMatchObject({ date: null, status: 'undated', rule: null });
    expect(tl.phases[2].items.map((i) => i.step.id)).toEqual(['maternity-grant', 'county-grant']);
  });
  it('reports the nearest upcoming dated item', () => {
    expect(tl.next?.step.id).toBe('prepare-leave');
  });
});

describe('buildTimeline: roles', () => {
  it('shows father-only steps to fathers and hides mother-only ones', () => {
    const tl = buildTimeline(plan, { role: 'father', dueDate: '2027-06-15' }, TODAY);
    expect(items(tl).map((i) => i.step.id)).toEqual(['father-leave', 'register-birth', 'maternity-grant', 'county-grant']);
    expect(get(tl, 'father-leave')).toMatchObject({ date: '2027-06-15', status: 'upcoming', rule: '出生日當日起', estimated: true });
  });
});

describe('buildTimeline: birth-date mode', () => {
  it('drops due-date-anchored steps and does not mark dates as estimated', () => {
    const tl = buildTimeline(plan, { role: 'mother', birthDate: '2027-02-10' }, TODAY);
    expect(get(tl, 'prepare-leave')).toBeUndefined();
    expect(tl.total).toBe(3);
    expect(get(tl, 'register-birth')).toMatchObject({ date: '2027-04-11', estimated: false, status: 'upcoming' });
  });
  it('prefers the birth date when both dates are given', () => {
    const tl = buildTimeline(plan, { role: 'mother', birthDate: '2027-02-10', dueDate: '2027-06-15' }, TODAY);
    expect(get(tl, 'register-birth')?.date).toBe('2027-04-11');
  });
  it('marks a deadline within 30 days as soon and a past one as overdue', () => {
    expect(get(buildTimeline(plan, { role: 'mother', birthDate: '2027-01-15' }, TODAY), 'register-birth')).toMatchObject({ date: '2027-03-16', status: 'soon' });
    const late = buildTimeline(plan, { role: 'mother', birthDate: '2026-12-01' }, TODAY);
    expect(get(late, 'register-birth')).toMatchObject({ date: '2027-01-30', status: 'overdue' });
    expect(late.next?.step.id).toBe('maternity-grant');
  });
  it('marks an already-open "opens" step as open and it is not "next"', () => {
    const tl = buildTimeline(plan, { role: 'father', birthDate: '2027-01-01' }, TODAY);
    expect(get(tl, 'father-leave')).toMatchObject({ date: '2027-01-01', status: 'open' });
    expect(tl.next?.step.id).not.toBe('father-leave');
  });
});

describe('buildTimeline: the 30-day boundary', () => {
  it('treats exactly 30 days as soon and 31 days as upcoming', () => {
    expect(get(buildTimeline(plan, { role: 'mother', dueDate: '2027-04-30' }, TODAY), 'prepare-leave')).toMatchObject({ date: '2027-03-31', status: 'soon' });
    expect(get(buildTimeline(plan, { role: 'mother', dueDate: '2027-05-01' }, TODAY), 'prepare-leave')).toMatchObject({ date: '2027-04-01', status: 'upcoming' });
  });
});

describe('buildTimeline: filters', () => {
  it('filters by insurance and county, and keeps everything when unanswered', () => {
    const base: Answers = { role: 'mother', dueDate: '2027-06-15' };
    const ids = (a: Answers) => items(buildTimeline(plan, a, TODAY)).map((i) => i.step.id);
    expect(ids({ ...base, insurance: 'civil' })).not.toContain('maternity-grant');
    expect(ids({ ...base, insurance: 'labor' })).toContain('maternity-grant');
    expect(ids({ ...base, county: '新北市' })).not.toContain('county-grant');
    expect(ids({ ...base, county: '臺北市' })).toContain('county-grant');
    expect(ids(base)).toEqual(expect.arrayContaining(['maternity-grant', 'county-grant']));
  });
  it('filters by income band', () => {
    const p = planSchema.parse(makePlan());
    p.steps.find((s) => s.id === 'county-grant')!.appliesTo = { incomeBands: ['low'] };
    const has = (a: Answers) => items(buildTimeline(p, a, TODAY)).some((i) => i.step.id === 'county-grant');
    expect(has({ role: 'mother', incomeBand: 'general' })).toBe(false);
    expect(has({ role: 'mother', incomeBand: 'low' })).toBe(true);
    expect(has({ role: 'mother' })).toBe(true);
  });
});

describe('buildTimeline: no dates entered', () => {
  it('keeps every applicable step undated and has no next item', () => {
    const tl = buildTimeline(plan, { role: 'mother' }, TODAY);
    expect(tl.total).toBe(4);
    expect(items(tl).every((i) => i.date === null && i.status === 'undated')).toBe(true);
    expect(get(tl, 'register-birth')?.rule).toBe('出生日後60天內');
    expect(tl.next).toBeNull();
  });
});
