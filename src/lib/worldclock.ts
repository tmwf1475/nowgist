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

export function timeIn(zone: string, date: Date): WallClock {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  // hourCycle h23 can still yield 24 in some engines at midnight; normalise.
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') % 24, minute: get('minute') };
}

function wallAsUtcMs(zone: string, date: Date): number {
  const t = timeIn(zone, date);
  return Date.UTC(t.year, t.month - 1, t.day, t.hour, t.minute);
}

/** Hours to add to zoneA's wall clock to get zoneB's wall clock at this instant. */
export function diffHours(zoneA: string, zoneB: string, date: Date): number {
  const trunc = new Date(Math.floor(date.getTime() / 60_000) * 60_000);
  return (wallAsUtcMs(zoneB, trunc) - wallAsUtcMs(zoneA, trunc)) / 3_600_000;
}

const pad = (n: number, w = 2) => String(n).padStart(w, '0');

/** `YYYY-MM-DD HH:mm` in the zone. `locale` is accepted for API symmetry; output is locale-neutral. */
export function formatIn(zone: string, date: Date, _locale: string): string {
  const t = timeIn(zone, date);
  return `${pad(t.year, 4)}-${pad(t.month)}-${pad(t.day)} ${pad(t.hour)}:${pad(t.minute)}`;
}
