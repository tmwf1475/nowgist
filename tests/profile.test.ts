import { describe, expect, it } from 'vitest';
import { buildProfile } from '../src/lib/profile';

describe('buildProfile', () => {
  it('turns an empty form into all nulls', () => {
    expect(buildProfile({})).toEqual({
      age: null, county: null, status: null, childCount: null, isRenting: null, incomeBand: null,
    });
  });
  it('parses valid answers', () => {
    const p = buildProfile({
      age: '30', county: '臺北市', status: 'student', childCount: '2', isRenting: 'yes', incomeBand: 'low',
    });
    expect(p).toEqual({
      age: 30, county: '臺北市', status: 'student', childCount: 2, isRenting: true, incomeBand: 'low',
    });
  });
  it('maps isRenting no to false and blank to null', () => {
    expect(buildProfile({ isRenting: 'no' }).isRenting).toBe(false);
    expect(buildProfile({ isRenting: '' }).isRenting).toBeNull();
  });
  it('rejects invalid ages', () => {
    for (const bad of ['-5', 'abc', '3.5', '', '200']) {
      expect(buildProfile({ age: bad }).age).toBeNull();
    }
  });
  it('rejects values outside the allowed lists', () => {
    const p = buildProfile({ county: '火星市', status: 'wizard', incomeBand: 'rich' });
    expect(p.county).toBeNull();
    expect(p.status).toBeNull();
    expect(p.incomeBand).toBeNull();
  });

  it('parses numbers strictly', () => {
    for (const bad of ['1e1', '0x1E', '+5', '3.0', '١٢']) {
      expect(buildProfile({ age: bad }).age, bad).toBeNull();
      expect(buildProfile({ childCount: bad }).childCount, bad).toBeNull();
    }
    expect(buildProfile({ age: ' 30 ' }).age).toBe(30);
    expect(buildProfile({ age: '30' }).age).toBe(30);
    expect(buildProfile({ age: '0' }).age).toBe(0);
  });
});
