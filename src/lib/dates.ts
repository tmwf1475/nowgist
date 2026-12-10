export const STALE_AFTER_DAYS = 90;

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function isExpired(deadline: string | null, todayStr: string): boolean {
  return deadline !== null && deadline < todayStr;
}

export function isStale(lastVerified: string, todayStr: string, limit = STALE_AFTER_DAYS): boolean {
  return daysBetween(lastVerified, todayStr) > limit;
}

export function today(): string {
  const override = process.env.NOWGIST_TODAY;
  if (override) return override;
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
}

export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function addMonths(date: string, n: number): string {
  const [y, m, day] = date.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12);
  const nm = total - ny * 12;
  const last = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return new Date(Date.UTC(ny, nm, Math.min(day, last))).toISOString().slice(0, 10);
}
