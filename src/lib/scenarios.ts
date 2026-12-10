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

export function scenarioFields(key: string | null): { fields: Record<string, string>; note?: string } {
  if (key === null || !Object.hasOwn(SCENARIOS, key)) return { fields: {} };
  const s = SCENARIOS[key];
  return s.note ? { fields: { ...s.fields }, note: s.note } : { fields: { ...s.fields } };
}
