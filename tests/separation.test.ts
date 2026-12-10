import { describe, expect, it } from 'vitest';
import { planSchema } from '../src/lib/plan-schema';
import { buildTimeline, ruleText } from '../src/lib/planner';
import { makePlan } from './helpers';

const step = {
  id: 'apply-benefit', title: '申請失業給付', summary: '離職後向公立就業服務機構辦理失業認定。',
  phase: 'after', timing: { kind: 'dated', anchor: 'separationDate', offset: { amount: 2, unit: 'months', direction: 'after' }, bound: 'deadline' },
  evidence: { quote: '範例引文內容', sourceUrl: 'https://example.gov.tw/x' }, lastVerified: '2026-12-10',
};
const plan = planSchema.parse(makePlan({ id: 'laid-off', anchors: ['separationDate'], phases: [{ id: 'after', label: '離職後' }], steps: [step], partnerNote: undefined, notCovered: undefined }));

describe('separationDate anchor', () => {
  it('is accepted by the schema', () => {
    expect(plan.anchors).toEqual(['separationDate']);
  });
  it('words the rule with 離職日', () => {
    expect(ruleText(step.timing as never)).toBe('離職日後2個月內');
  });
  it('dates the step from the given separation date', () => {
    const tl = buildTimeline(plan, { role: 'mother', separationDate: '2026-12-01' }, '2026-12-10');
    expect(tl.phases[0].items[0]).toMatchObject({ date: '2027-02-01', estimated: false, status: 'upcoming' });
  });
  it('leaves the step undated without a separation date', () => {
    const tl = buildTimeline(plan, { role: 'mother' }, '2026-12-10');
    expect(tl.phases[0].items[0]).toMatchObject({ date: null, status: 'undated' });
  });
});
