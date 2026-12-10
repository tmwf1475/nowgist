import { describe, expect, it } from 'vitest';
import { planSchema } from '../src/lib/plan-schema';
import { makePlan } from './helpers';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const find = (p: any, id: string) => p.steps.find((s: any) => s.id === id);
const messages = (p: unknown) => {
  const r = planSchema.safeParse(p);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
};

describe('planSchema', () => {
  it('accepts the fixture plan', () => {
    expect(messages(makePlan())).toEqual([]);
  });

  it('accepts partnerNote and notCovered and rejects empty strings', () => {
    const p = makePlan();
    expect(p.partnerNote.father).toBeTruthy();
    expect(p.notCovered.length).toBeGreaterThan(0);
    expect(planSchema.safeParse(p).success).toBe(true);
    expect(planSchema.safeParse({ ...p, partnerNote: { father: '' } }).success).toBe(false);
    expect(planSchema.safeParse({ ...p, notCovered: [''] }).success).toBe(false);
    const { partnerNote, notCovered, ...bare } = p;
    expect(planSchema.safeParse(bare).success).toBe(true);
  });

  it('accepts an undated step that has no evidence', () => {
    const p = makePlan();
    expect(find(p, 'county-grant').evidence).toBeUndefined();
    expect(planSchema.safeParse(p).success).toBe(true);
  });

  it('rejects a dated step without evidence', () => {
    const p = makePlan();
    delete find(p, 'register-birth').evidence;
    expect(messages(p).join('\n')).toContain('steps.1.evidence');
  });

  it('rejects an evidence quote that is too short or a non-http source', () => {
    const p = makePlan();
    find(p, 'register-birth').evidence = { quote: 'ab', sourceUrl: 'ftp://x.test/a' };
    expect(messages(p).length).toBeGreaterThanOrEqual(2);
  });

  it('rejects a step whose phase is not declared', () => {
    const p = makePlan();
    find(p, 'register-birth').phase = 'nope';
    expect(messages(p).join('\n')).toContain('steps.1.phase');
  });

  it('rejects duplicate step ids and duplicate phase ids', () => {
    const p = makePlan();
    p.steps[1].id = p.steps[0].id;
    p.phases[1].id = p.phases[0].id;
    const m = messages(p).join('\n');
    expect(m).toContain('steps.1.id');
    expect(m).toContain('phases.1.id');
  });

  it('rejects a dated step whose anchor is not listed in the plan anchors', () => {
    const p = makePlan({ anchors: ['dueDate'] });
    expect(messages(p).join('\n')).toContain('steps.1.timing.anchor');
  });

  it('rejects negative, fractional or oversized offsets and unknown units', () => {
    for (const bad of [-1, 1.5, 5000]) {
      const p = makePlan();
      find(p, 'register-birth').timing.offset.amount = bad;
      expect(planSchema.safeParse(p).success).toBe(false);
    }
    const p = makePlan();
    find(p, 'register-birth').timing.offset.unit = 'years';
    expect(planSchema.safeParse(p).success).toBe(false);
  });

  it('rejects non-slug ids and empty filter lists and a bad lastVerified', () => {
    expect(planSchema.safeParse(makePlan({ id: 'Bad Id' })).success).toBe(false);
    const p = makePlan();
    find(p, 'prepare-leave').appliesTo = { roles: [] };
    expect(planSchema.safeParse(p).success).toBe(false);
    const q = makePlan();
    find(q, 'prepare-leave').lastVerified = '2026-02-30';
    expect(planSchema.safeParse(q).success).toBe(false);
  });
});
