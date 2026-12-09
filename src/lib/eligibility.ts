import type { County, Eligibility, IncomeBand, Status } from './schema';

export interface Profile {
  age: number | null;
  county: County | null;
  status: Status | null;
  childCount: number | null;
  isRenting: boolean | null;
  incomeBand: IncomeBand | null;
}

export type Verdict = 'likely' | 'verify' | 'no';

export interface Result {
  verdict: Verdict;
  reasons: string[];
}

export function evaluate(e: Eligibility, p: Profile): Result {
  const fails: string[] = [];
  const unknown: string[] = [];

  const check = (known: boolean, ok: boolean, failMsg: string, unknownMsg: string) => {
    if (!known) unknown.push(unknownMsg);
    else if (!ok) fails.push(failMsg);
  };

  if (e.minAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) >= e.minAge, `年齡需滿 ${e.minAge} 歲`, `請提供年齡（需滿 ${e.minAge} 歲）`);
  }
  if (e.maxAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) <= e.maxAge, `年齡需在 ${e.maxAge} 歲以下`, `請提供年齡（需在 ${e.maxAge} 歲以下）`);
  }
  if (e.counties && e.counties.length > 0) {
    const list = e.counties.join('、');
    check(p.county !== null, p.county !== null && e.counties.includes(p.county), `限 ${list} 居民`, `請選擇戶籍縣市（限 ${list}）`);
  }
  if (e.statuses && e.statuses.length > 0) {
    check(p.status !== null, p.status !== null && e.statuses.includes(p.status), '身分類別不符', '請選擇身分類別');
  }
  if (e.requiresChildren) {
    check(p.childCount !== null, (p.childCount ?? 0) >= 1, '需有子女', '請提供子女人數');
  }
  if (e.requiresRenting) {
    check(p.isRenting !== null, p.isRenting === true, '需為租屋者', '請說明是否租屋');
  }
  if (e.incomeBands && e.incomeBands.length > 0) {
    check(p.incomeBand !== null, p.incomeBand !== null && e.incomeBands.includes(p.incomeBand), '所得級距不符', '請選擇所得級距');
  }

  if (fails.length > 0) return { verdict: 'no', reasons: fails };
  const reasons = [...unknown, ...e.manualChecks];
  return { verdict: reasons.length > 0 ? 'verify' : 'likely', reasons };
}
