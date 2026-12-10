import { readFileSync } from 'node:fs';
export function makeSubsidy(overrides: Record<string, unknown> = {}) {
  return {
    id: 'sample-rent',
    name: '範例租屋補助',
    agency: '範例機關',
    category: 'housing',
    sourceUrl: 'https://example.com/sample',
    summary: '這是測試用的範例補助摘要。',
    amount: '每月最高 3,000 元',
    deadline: '2026-12-31',
    howToApply: '至範例機關網站線上申請。',
    eligibility: {
      minAge: 20,
      counties: ['臺北市'],
      requiresRenting: true,
      manualChecks: ['需無自有住宅'],
    },
    lastVerified: '2026-12-01',
    status: 'active',
    evidence: [
      { field: 'amount', quote: '每月最高補助三千元' },
      { field: 'deadline', quote: '受理至十二月三十一日' },
      { field: 'minAge', quote: '年滿二十歲' },
      { field: 'counties', quote: '設籍臺北市' },
      { field: 'requiresRenting', quote: '於本市租屋' },
    ],
    ...overrides,
  };
}

export function makePlan(overrides: Record<string, unknown> = {}) {
  const base = JSON.parse(readFileSync(new URL('./fixtures/plans/sample-birth.json', import.meta.url), 'utf8'));
  return { ...base, ...overrides };
}
