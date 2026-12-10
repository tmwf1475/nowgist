import { describe, expect, it } from 'vitest';
import { SCENARIOS, scenarioFields } from '../src/lib/scenarios';

describe('scenarioFields', () => {
  it('maps known scenarios to form fields', () => {
    expect(scenarioFields('senior').fields).toEqual({ age: '65' });
    expect(scenarioFields('employment').fields).toEqual({ status: 'jobseeker' });
    expect(scenarioFields('housing').fields).toEqual({ isRenting: 'yes' });
    expect(scenarioFields('student').fields).toEqual({ status: 'student' });
    expect(scenarioFields('family').fields).toEqual({ childCount: '1' });
  });
  it('gives disability a note and no fields', () => {
    const r = scenarioFields('disability');
    expect(r.fields).toEqual({});
    expect(r.note).toContain('手動確認');
  });
  it('ignores unknown, empty and prototype keys', () => {
    for (const k of [null, '', 'wizard', 'constructor', '__proto__']) {
      expect(scenarioFields(k)).toEqual({ fields: {} });
    }
  });
  it('keeps keys in sync with the nav shortcuts', () => {
    expect(Object.keys(SCENARIOS).sort()).toEqual(['disability', 'employment', 'family', 'housing', 'senior', 'student']);
  });
});
