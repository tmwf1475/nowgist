import { isExpired } from './dates';
import { evaluate, type Profile, type Verdict } from './eligibility';
import type { Locale } from './i18n/format';
import type { SubsidyView } from './load';

export type Benefit = Pick<SubsidyView, 'id' | 'name' | 'category' | 'agency' | 'amount' | 'deadline' | 'eligibility' | 'sourceUrl' | 'howToApply' | 'lastVerified'>;
export interface BenefitRow { item: Benefit; reasons: string[] }

// A shortcut expresses interest only. It cannot tell us age, employment or household size.
export function scenarioTopic(key: string | null): string {
  if (key === 'student') return 'education';
  return key && ['family','housing','employment','senior','disability'].includes(key) ? key : '';
}

export function matchesTopic(item: Benefit, topic: string) {
  if (topic === 'disability') return /disability|disabled-student/.test(item.id)
    || ['occupational-injury-subsidies','farmer-health-insurance'].includes(item.id);
  return !topic || item.category === topic;
}

export function benefitMatches(items: Benefit[], profile: Profile, topic: string, today: string, locale: Locale) {
  const groups: Record<Verdict, BenefitRow[]> = { likely: [], verify: [], no: [] };
  for (const item of items) {
    if (!matchesTopic(item, topic) || isExpired(item.deadline, today)) continue;
    const { verdict, reasons } = evaluate(item.eligibility, profile, locale);
    groups[verdict].push({ item, reasons });
  }
  for (const group of Object.values(groups)) {
    group.sort(({item:a},{item:b}) => {
      if (!!a.deadline !== !!b.deadline) return a.deadline ? -1 : 1;
      if (a.deadline && b.deadline && a.deadline !== b.deadline) return a.deadline.localeCompare(b.deadline);
      const local = (item: Benefit) => Number(!!profile.county && item.eligibility.counties?.includes(profile.county));
      return local(b) - local(a) || a.name.localeCompare(b.name, locale === 'zh' ? 'zh-Hant' : 'en');
    });
  }
  return groups;
}
