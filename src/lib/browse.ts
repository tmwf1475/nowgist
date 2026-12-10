import { daysBetween } from './dates';
import type { SubsidyView } from './load';

export function closingSoon(all: SubsidyView[], now: string, days = 30): SubsidyView[] {
  return all
    .filter((s) => !s.expired && s.deadline !== null && daysBetween(now, s.deadline) <= days)
    .sort((a, b) => (a.deadline! < b.deadline! ? -1 : 1));
}

export function recentlyVerified(all: SubsidyView[], n = 6): SubsidyView[] {
  return [...all]
    .filter((s) => !s.expired)
    .sort((a, b) => (a.lastVerified === b.lastVerified ? a.id.localeCompare(b.id) : a.lastVerified < b.lastVerified ? 1 : -1))
    .slice(0, n);
}

export function byCategory(all: SubsidyView[], key: string): SubsidyView[] {
  return all.filter((s) => s.category === key);
}

export function byCounty(all: SubsidyView[], county: string): SubsidyView[] {
  return all.filter((s) => (s.eligibility.counties ?? []).includes(county as never));
}
