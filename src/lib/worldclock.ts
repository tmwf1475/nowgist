export const ZONES = [
  'Asia/Taipei',
  'Asia/Tokyo',
  'Asia/Seoul',
  'Asia/Singapore',
  'Asia/Bangkok',
  'Asia/Hong_Kong',
  'Europe/London',
  'Europe/Paris',
  'America/New_York',
  'America/Los_Angeles',
  'Australia/Sydney',
] as const;

export type Zone = (typeof ZONES)[number];

export type WallClock = { year: number; month: number; day: number; hour: number; minute: number };

/**
 * Wall-clock parts in `zone`. Throws Error('invalid date') for an invalid Date
 * and Error('invalid zone') for an unknown zone id; callers (UI) must catch.
 */
export function timeIn(zone: string, date: Date): WallClock {
  if (Number.isNaN(date.getTime())) throw new Error('invalid date');
  let fmt: Intl.DateTimeFormat;
  try {
    fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    throw new Error('invalid zone');
  }
  const parts = fmt.formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  // hourCycle h23 can still yield 24 in some engines at midnight; normalise.
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') % 24, minute: get('minute') };
}

function wallAsUtcMs(zone: string, date: Date): number {
  const t = timeIn(zone, date);
  return Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
}

/** Hours to add to zoneA's wall clock to get zoneB's. Throws like timeIn on invalid date or zone. */
export function diffHours(zoneA: string, zoneB: string, date: Date): number {
  const trunc = new Date(Math.floor(date.getTime() / 60_000) * 60_000);
  return (wallAsUtcMs(zoneB, trunc) - wallAsUtcMs(zoneA, trunc)) / 3_600_000;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** `YYYY-MM-DD HH:mm` in the zone (locale-neutral). Throws like timeIn on invalid date or zone. */
export function formatIn(zone: string, date: Date): string {
  const t = timeIn(zone, date);
  return `${pad(t.year, 4)}-${pad(t.month)}-${pad(t.day)} ${pad(t.hour)}:${pad(t.minute)}`;
}
