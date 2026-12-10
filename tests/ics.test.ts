import { describe, expect, it } from 'vitest';
import { buildIcs, escapeIcs, foldLine } from '../src/lib/ics';
import { planSchema } from '../src/lib/plan-schema';
import { buildTimeline, type Answers } from '../src/lib/planner';
import { makePlan } from './helpers';

const plan = planSchema.parse(makePlan());
const NOW = '2026-12-10T08:00:00.000Z';
const TODAY = '2027-03-01';
const timeline = (a: Answers) => buildTimeline(plan, a, TODAY).phases.flatMap((p) => p.items);
const unfold = (s: string) => s.replace(/\r\n /g, '');

describe('escapeIcs', () => {
  it('escapes backslash, semicolon, comma and newlines', () => {
    expect(escapeIcs('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });
});

describe('foldLine', () => {
  it('leaves short lines alone', () => {
    expect(foldLine('SUMMARY:short')).toBe('SUMMARY:short');
  });
  it('folds long CJK lines within 75 bytes and unfolds back to the original', () => {
    const line = `DESCRIPTION:${'測試中文內容'.repeat(20)}`;
    const folded = foldLine(line);
    const enc = new TextEncoder();
    for (const part of folded.split('\r\n')) expect(enc.encode(part).length).toBeLessThanOrEqual(75);
    expect(unfold(folded)).toBe(line);
  });
});

describe('buildIcs', () => {
  const opts = { planName: '範例生育規劃（測試用）', now: NOW };

  it('returns null when nothing has a date', () => {
    expect(buildIcs(timeline({ role: 'mother' }), opts)).toBeNull();
  });

  it('returns null when every dated item is overdue', () => {
    const only = timeline({ role: 'mother', birthDate: '2026-01-01' }).filter((i) => i.step.id === 'register-birth');
    expect(only[0].status).toBe('overdue');
    expect(buildIcs(only, opts)).toBeNull();
  });

  it('does not export an already-open step', () => {
    const items = timeline({ role: 'father', birthDate: '2027-01-01' });
    const fl = items.find((i) => i.step.id === 'father-leave')!;
    expect(fl.status).toBe('open');
    expect(buildIcs(items, opts)).not.toContain('father-leave');
  });

  it('emits one all-day event per dated, non-overdue item with CRLF endings', () => {
    const ics = buildIcs(timeline({ role: 'mother', dueDate: '2027-06-15' }), opts)!;
    expect(ics.startsWith('BEGIN:VCALENDAR\r\nVERSION:2.0\r\n')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(ics.match(/\n/g)!.length).toBe(ics.match(/\r\n/g)!.length);
    const text = unfold(ics);
    expect((text.match(/BEGIN:VEVENT/g) ?? []).length).toBe(3);
    expect(text).toContain('DTSTAMP:20261210T080000Z');
    expect(text).toContain('DTSTART;VALUE=DATE:20270516');
    expect(text).toContain('DTEND;VALUE=DATE:20270517');
    expect(text).toContain('UID:prepare-leave-20270516@nowgist');
    expect(text).toContain('SUMMARY:提出請假申請（測試）（預產期前30天須完成）');
  });

  it('notes in the description when a date is estimated from the due date', () => {
    const text = unfold(buildIcs(timeline({ role: 'mother', dueDate: '2027-06-15' }), opts)!);
    expect(text).toContain('日期依預產期估算');
    expect(text).toContain('以主管機關公告為準');
  });

  it('skips overdue items but keeps the others', () => {
    const text = unfold(buildIcs(timeline({ role: 'mother', birthDate: '2026-12-01' }), opts)!);
    expect((text.match(/BEGIN:VEVENT/g) ?? []).length).toBe(1);
    expect(text).toContain('UID:maternity-grant-20270601@nowgist');
  });
});
