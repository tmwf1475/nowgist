import type { Profile } from './eligibility';
import { COUNTIES, INCOME_BANDS, STATUSES } from './schema';

function wholeNumber(v: string | undefined, max: number): number | null {
  if (v === undefined || v.trim() === '') return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= max ? n : null;
}

function oneOf<T extends string>(v: string | undefined, allowed: readonly T[]): T | null {
  return v !== undefined && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

export function buildProfile(f: Record<string, string>): Profile {
  return {
    age: wholeNumber(f.age, 120),
    county: oneOf(f.county, COUNTIES),
    status: oneOf(f.status, STATUSES),
    childCount: wholeNumber(f.childCount, 30),
    isRenting: f.isRenting === 'yes' ? true : f.isRenting === 'no' ? false : null,
    incomeBand: oneOf(f.incomeBand, INCOME_BANDS),
  };
}
