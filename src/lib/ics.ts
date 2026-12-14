import { addDays } from './dates';
import type { Locale } from './i18n/format';
import type { TimelineItem } from './planner';

export function escapeIcs(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function foldLine(line: string): string {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      parts.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // a continuation line starts with one space
    }
    cur += ch;
    bytes += b;
  }
  parts.push(cur);
  return parts.join('\r\n ');
}

const compact = (date: string) => date.replace(/-/g, '');

export function buildIcs(items: TimelineItem[], opts: { planName: string; now: string; locale?: Locale }): string | null {
  const dated = items.filter((i) => i.date !== null && i.status !== 'overdue' && i.status !== 'open');
  if (dated.length === 0) return null;
  const stamp = opts.now.replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//NowGist//Planner//${opts.locale === 'en' ? 'EN' : 'ZH'}`,
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:${escapeIcs(opts.planName)}`,
  ];
  for (const item of dated) {
    const date = item.date as string;
    const en = opts.locale === 'en';
    const note = (text: string) => (en ? ` (${text})` : `（${text}）`);
    const summary = `${item.step.title}${item.rule ? note(item.rule) : ''}`;
    const description = `${item.step.summary}${item.estimated ? note(en ? 'date estimated from the due date' : '日期依預產期估算') : ''}${note(en ? 'official announcements prevail' : '以主管機關公告為準')}`;
    lines.push(
      'BEGIN:VEVENT',
      `UID:${item.step.id}-${compact(date)}@nowgist`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
      `SUMMARY:${escapeIcs(summary)}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
