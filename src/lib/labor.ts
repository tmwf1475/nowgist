import { addMonths } from './dates';

/** Whole months from `start` up to `end` (end exclusive of a partial month). */
export function fullMonths(start: string, end: string): number {
  if (end < start) return 0;
  let n = 0;
  while (addMonths(start, n + 1) <= end) n++;
  return n;
}

export interface LeaveResult { months: number; days: number }

/** 勞動基準法第 38 條第 1 項：特別休假日數（依繼續工作期間）。 */
export function annualLeave(start: string, asOf: string): LeaveResult {
  const months = fullMonths(start, asOf);
  const years = Math.floor(months / 12);
  let days = 0;
  if (months >= 6 && months < 12) days = 3;
  else if (years === 1) days = 7;
  else if (years === 2) days = 10;
  else if (years >= 3 && years < 5) days = 14;
  else if (years >= 5 && years < 10) days = 15;
  else if (years >= 10) days = Math.min(30, 15 + (years - 9));
  return { months, days };
}

/** 勞基法施行細則第 24-1 條：未休日數 × 一日工資（月薪 ÷ 30）。 */
export function unusedLeavePay(unusedDays: number, monthlyWage: number): number {
  return Math.round((unusedDays * monthlyWage) / 30);
}

export type SeveranceSystem = 'old' | 'new';

export interface SeveranceResult { months: number; amount: number; capped: boolean }

/**
 * 資遣費。舊制（勞基法第 17 條）：每滿一年一個月平均工資，剩餘月數按比例，未滿一個月以一個月計。
 * 新制（勞工退休金條例第 12 條）：每滿一年二分之一個月，按比例，最高六個月。
 * 兩制皆以「整月數 + 不足一個月以一個月計」換算年資。
 */
export function severance(system: SeveranceSystem, start: string, end: string, monthlyAvgWage: number): SeveranceResult {
  const full = fullMonths(start, end);
  const months = full + (addMonths(start, full) < end ? 1 : 0);
  if (system === 'old') return { months, amount: Math.round((monthlyAvgWage * months) / 12), capped: false };
  const raw = (monthlyAvgWage * months) / 24;
  const cap = monthlyAvgWage * 6;
  return { months, amount: Math.round(Math.min(raw, cap)), capped: raw > cap };
}

export interface OvertimeResult { pay: number; counted: number; excess: number }

/** 勞基法第 24 條第 1 項（平日延長工時）：前 2 小時加給 1/3，再 2 小時加給 2/3；以上為最低標準。 */
export function weekdayOvertime(hourlyWage: number, hours: number): OvertimeResult {
  const first = Math.min(hours, 2);
  const second = Math.min(Math.max(hours - 2, 0), 2);
  const pay = hourlyWage * first * (4 / 3) + hourlyWage * second * (5 / 3);
  return { pay: Math.round(pay), counted: first + second, excess: Math.max(hours - 4, 0) };
}
