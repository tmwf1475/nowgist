import { addDays, daysBetween } from './dates';

export { addDays, daysBetween };

export type DateResult<T> = { ok: true; value: T } | { ok: false; error: string };

const ZH = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MAX_DAYS = 3_000_000;

/** Strict YYYY-MM-DD calendar check. Years 0000-0099 are rejected (Date.UTC maps them to 19xx). */
export function isValidIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

export function daysBetweenSafe(from: string, to: string): DateResult<number> {
  if (!isValidIsoDate(from) || !isValidIsoDate(to)) return { ok: false, error: 'invalid date' };
  return { ok: true, value: daysBetween(from, to) };
}

export function addDaysSafe(date: string, n: number): DateResult<string> {
  if (!isValidIsoDate(date)) return { ok: false, error: 'invalid date' };
  if (!Number.isInteger(n) || Math.abs(n) > MAX_DAYS) return { ok: false, error: 'invalid day count' };
  const out = addDays(date, n);
  if (!isValidIsoDate(out)) return { ok: false, error: 'out of range' };
  return { ok: true, value: out };
}

function weekdayIndex(date: string): number | null {
  if (!isValidIsoDate(date)) return null;
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

export function weekdayZh(date: string): string | null {
  const i = weekdayIndex(date);
  return i === null ? null : ZH[i];
}

export function weekdayEn(date: string): string | null {
  const i = weekdayIndex(date);
  return i === null ? null : EN[i];
}
