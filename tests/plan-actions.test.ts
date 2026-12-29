import { describe, expect, it } from 'vitest';
import { plansFor } from '../src/lib/localized';
import { buildTimeline, needsConfirmation, remainingTasks, type Answers } from '../src/lib/planner';
import { buildIcs } from '../src/lib/ics';

const now = '2026-12-29';
function tasks(id: string, input: Partial<Answers>, locale: 'zh'|'en' = 'zh') {
  const plan = plansFor(locale).find(p => p.id === id)!;
  const a: Answers = { role:'mother', ...input };
  return buildTimeline(plan, a, now, locale).phases.flatMap(p => p.items)
    .filter(i => !needsConfirmation(i.step, a));
}

describe('personal deadline checklists', () => {
  it('uses separate dates for withdrawal and litigation, in both languages', () => {
    for (const locale of ['zh','en'] as const) {
      const input = {withdrawalDate:now};
      const first = tasks('laid-off', input, locale);
      expect(first.filter(i=>i.date).map(i=>i.date)).toEqual(['2028-12-29']);
      const both = tasks('laid-off', {...input, dismissalDate:'2026-11-30'}, locale);
      const next = remainingTasks(both,new Set()).next!;
      expect(next.date).toBe('2027-05-30');
      const after = remainingTasks(both,new Set([next.step.id]));
      expect(after.next?.date).toBe('2028-12-29');
      expect(buildIcs(after.upcoming,{planName:'test',now:now+'T00:00:00Z'})).not.toContain('mass-layoff');
    }
  });
  it('does not assign grants when the city or insurance is missing', () => {
    const all = tasks('birth',{dueDate:'2027-01-01'});
    expect(all.some(i => i.step.appliesTo?.counties || i.step.appliesTo?.insurance)).toBe(false);
    expect(all.find(i => i.step.id==='register-birth')).toMatchObject({date:'2027-03-02', estimated:true});
  });
  it('keeps calendar months, days and registration deadlines distinct', () => {
    const date = (county: Answers['county']) => tasks('birth',{birthDate:'2027-01-01',county}).find(i=>i.step.appliesTo?.counties)?.date;
    expect(date('新北市')).toBe('2028-01-01');
    expect(date('臺中市')).toBe('2027-07-01');
    expect(date('臺南市')).toBe('2027-06-30');
  });
});
