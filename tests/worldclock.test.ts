import { describe, expect, it } from 'vitest';
import { ZONES, diffHours, formatIn, timeIn } from '../src/lib/worldclock';

// Independent offset (hours) of a zone at an instant, via Intl longOffset names.
function offsetHours(zone: string, d: Date): number {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'longOffset' })
    .formatToParts(d)
    .find((p) => p.type === 'timeZoneName')!.value;
  const m = /GMT(?:([+-])(\d{2}):(\d{2}))?/.exec(name)!;
  if (!m[1]) return 0;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) + Number(m[3]) / 60);
}

describe('worldclock', () => {
  it('exports the fixed zone ids', () => {
    expect(ZONES).toEqual([
      'Asia/Taipei', 'Asia/Tokyo', 'Asia/Seoul', 'Asia/Singapore', 'Asia/Bangkok', 'Asia/Hong_Kong',
      'Europe/London', 'Europe/Paris', 'America/New_York', 'America/Los_Angeles', 'Australia/Sydney',
    ]);
  });
  it('Tokyo is +1h from Taipei in every month', () => {
    for (let m = 0; m < 12; m++) {
      expect(diffHours('Asia/Taipei', 'Asia/Tokyo', new Date(Date.UTC(2026, m, 15, 12)))).toBe(1);
    }
  });
  it('New York vs Taipei differs across DST, matching Intl', () => {
    const jan = new Date('2026-01-15T12:00:00Z');
    const jul = new Date('2026-07-15T12:00:00Z');
    const expJan = offsetHours('America/New_York', jan) - offsetHours('Asia/Taipei', jan);
    const expJul = offsetHours('America/New_York', jul) - offsetHours('Asia/Taipei', jul);
    expect(diffHours('Asia/Taipei', 'America/New_York', jan)).toBe(expJan);
    expect(diffHours('Asia/Taipei', 'America/New_York', jul)).toBe(expJul);
    expect(expJan).not.toBe(expJul);
  });
  it('diffHours matches Intl for every zone pair', () => {
    const d = new Date('2026-03-29T01:30:00Z');
    for (const a of ZONES) for (const b of ZONES) {
      expect(diffHours(a, b, d)).toBeCloseTo(offsetHours(b, d) - offsetHours(a, d), 9);
    }
  });
  it('formatIn gives YYYY-MM-DD HH:mm and never 24:00', () => {
    const d = new Date('2026-12-10T16:00:00Z');
    expect(formatIn('Asia/Taipei', d)).toBe('2026-12-11 00:00');
    expect(formatIn('Asia/Tokyo', d)).toBe('2026-12-11 01:00');
    expect(formatIn('America/New_York', d)).toBe('2026-12-10 11:00');
  });
  it('throws clear errors for invalid date or zone', () => {
    expect(() => timeIn('Asia/Taipei', new Date(NaN))).toThrow('invalid date');
    expect(() => formatIn('Asia/Taipei', new Date(NaN))).toThrow('invalid date');
    expect(() => diffHours('Asia/Taipei', 'Asia/Tokyo', new Date(NaN))).toThrow('invalid date');
    expect(() => timeIn('Not/AZone', new Date(0))).toThrow('invalid zone');
    expect(() => diffHours('Asia/Taipei', 'Not/AZone', new Date(0))).toThrow('invalid zone');
  });
  it('timeIn returns the zone wall-clock parts', () => {
    const t = timeIn('Asia/Tokyo', new Date('2026-12-10T16:30:00Z'));
    expect(t).toEqual({ year: 2026, month: 12, day: 11, hour: 1, minute: 30 });
  });
});
