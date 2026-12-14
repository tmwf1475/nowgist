import type { Locale } from './i18n/format';

export interface Scenario { label: string; fields: Record<string, string>; note?: string }

export const SCENARIOS: Record<string, Scenario> = {
  family: { label: '育兒家庭', fields: { childCount: '1' } },
  senior: { label: '長者', fields: { age: '65' } },
  housing: { label: '租屋與購屋', fields: { isRenting: 'yes' } },
  employment: { label: '失業與就業', fields: { status: 'jobseeker' } },
  disability: {
    label: '身心障礙',
    fields: {},
    note: '身心障礙身分無法在這裡自動判斷，結果中的相關條件請手動確認。',
  },
  student: { label: '學生', fields: { status: 'student' } },
};

const EN_LABELS: Record<string, string> = {
  family: 'Families with children', senior: 'Seniors', housing: 'Renting or buying a home',
  employment: 'Job loss and job search', disability: 'Disability', student: 'Students',
};
const EN_NOTES: Record<string, string> = {
  disability: 'Disability status cannot be checked automatically here. Please confirm the related conditions in the results yourself.',
};

export const scenariosFor = (locale: Locale = 'zh'): Record<string, Scenario> =>
  locale !== 'en' ? SCENARIOS : Object.fromEntries(Object.entries(SCENARIOS).map(([key, s]) =>
    [key, { label: EN_LABELS[key]!, fields: s.fields, ...(EN_NOTES[key] ? { note: EN_NOTES[key] } : {}) }]));

export function scenarioFields(key: string | null, locale: Locale = 'zh'): { fields: Record<string, string>; note?: string } {
  if (key === null || !Object.hasOwn(SCENARIOS, key)) return { fields: {} };
  const s = scenariosFor(locale)[key]!;
  return s.note ? { fields: { ...s.fields }, note: s.note } : { fields: { ...s.fields } };
}
