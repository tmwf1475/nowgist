import type { Locale } from './i18n/format';
import { countyName, joinList } from './labels';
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

export function evaluate(e: Eligibility, p: Profile, locale: Locale = 'zh'): Result {
  const say = (zh: string, en: string) => (locale === 'en' ? en : zh);
  const fails: string[] = [];
  const unknown: string[] = [];
  let passed = 0;

  const check = (known: boolean, ok: boolean, failMsg: string, unknownMsg: string) => {
    if (!known) unknown.push(unknownMsg);
    else if (!ok) fails.push(failMsg);
    else passed += 1;
  };

  if (e.minAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) >= e.minAge, say(`年齡需滿 ${e.minAge} 歲`, `Must be at least ${e.minAge}`), say(`請提供年齡（需滿 ${e.minAge} 歲）`, `Enter your age (must be at least ${e.minAge})`));
  }
  if (e.maxAge !== undefined) {
    check(p.age !== null, (p.age ?? 0) <= e.maxAge, say(`年齡需在 ${e.maxAge} 歲以下`, `Must be ${e.maxAge} or younger`), say(`請提供年齡（需在 ${e.maxAge} 歲以下）`, `Enter your age (must be ${e.maxAge} or younger)`));
  }
  if (e.counties && e.counties.length > 0) {
    const list = joinList(e.counties.map((c) => countyName(c, locale)), locale);
    check(p.county !== null, p.county !== null && e.counties.includes(p.county), say(`限 ${list} 居民`, `Residents of ${list} only`), say(`請選擇戶籍縣市（限 ${list}）`, `Choose your county or city (${list} only)`));
  }
  if (e.statuses && e.statuses.length > 0) {
    check(p.status !== null, p.status !== null && e.statuses.includes(p.status), say('身分類別不符', 'Your status does not match'), say('請選擇身分類別', 'Choose your status'));
  }
  if (e.requiresChildren) {
    check(p.childCount !== null, (p.childCount ?? 0) >= 1, say('需有子女', 'Must have children'), say('請提供子女人數', 'Enter how many children you have'));
  }
  if (e.requiresRenting) {
    check(p.isRenting !== null, p.isRenting === true, say('需為租屋者', 'Must be renting'), say('請說明是否租屋', 'Say whether you rent'));
  }
  if (e.incomeBands && e.incomeBands.length > 0) {
    check(p.incomeBand !== null, p.incomeBand !== null && e.incomeBands.includes(p.incomeBand), say('所得級距不符', 'Your income group does not match'), say('請選擇所得級距', 'Choose your income group'));
  }

  // A definite failure always wins.
  if (fails.length > 0) return { verdict: 'no', reasons: fails };
  // Anything unanswered means we cannot say yet; list it together with the manual checks.
  if (unknown.length > 0) return { verdict: 'verify', reasons: [...unknown, ...e.manualChecks] };
  // The source has alternative paths or sub-groups the fields cannot express.
  if (e.confirmRequired) return { verdict: 'verify', reasons: [...e.manualChecks] };
  // Every machine-checkable condition passed. Manual checks are listed for the user to
  // confirm, but they do not downgrade the answer: "likely" is never a promise.
  if (passed > 0) return { verdict: 'likely', reasons: [...e.manualChecks] };
  // Nothing machine-checkable at all: with manual checks we know nothing about this person.
  if (e.manualChecks.length > 0) return { verdict: 'verify', reasons: [...e.manualChecks] };
  return { verdict: 'likely', reasons: [] };
}
