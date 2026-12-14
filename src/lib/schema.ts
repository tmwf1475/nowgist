import { z } from 'zod';

export const COUNTIES = [
  '臺北市', '新北市', '桃園市', '臺中市', '臺南市', '高雄市', '基隆市', '新竹市', '嘉義市',
  '新竹縣', '苗栗縣', '彰化縣', '南投縣', '雲林縣', '嘉義縣', '屏東縣', '宜蘭縣', '花蓮縣',
  '臺東縣', '澎湖縣', '金門縣', '連江縣',
] as const;
export const STATUSES = ['student', 'worker', 'jobseeker', 'retiree', 'other'] as const;
export const INCOME_BANDS = ['low', 'midlow', 'general'] as const; // 低收入戶／中低收入戶／一般
export const CATEGORIES = ['housing', 'family', 'education', 'employment', 'senior', 'other'] as const;
export const EVIDENCE_FIELDS = [
  'amount', 'deadline', 'minAge', 'maxAge', 'counties', 'statuses',
  'requiresChildren', 'requiresRenting', 'incomeBands',
] as const;

export type County = (typeof COUNTIES)[number];
export type Status = (typeof STATUSES)[number];
export type IncomeBand = (typeof INCOME_BANDS)[number];
export type Category = (typeof CATEGORIES)[number];
export type EvidenceField = (typeof EVIDENCE_FIELDS)[number];

export const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'must be YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === s;
  }, 'must be a real calendar date');

export const eligibilitySchema = z.object({
  minAge: z.number().int().min(0).max(120).optional(),
  maxAge: z.number().int().min(0).max(120).optional(),
  counties: z.array(z.enum(COUNTIES)).min(1, 'counties must list at least one value or be omitted').optional(),
  statuses: z.array(z.enum(STATUSES)).min(1, 'statuses must list at least one value or be omitted').optional(),
  requiresChildren: z.boolean().optional(),
  requiresRenting: z.boolean().optional(),
  incomeBands: z.array(z.enum(INCOME_BANDS)).min(1, 'incomeBands must list at least one value or be omitted').optional(),
  /** The machine fields are only necessary conditions: the checker never answers 'likely'. */
  confirmRequired: z.boolean().optional(),
  manualChecks: z.array(z.string().min(1)).default([]),
});
export type Eligibility = z.infer<typeof eligibilitySchema>;

const evidenceSchema = z.object({
  field: z.enum(EVIDENCE_FIELDS),
  quote: z.string().min(4),
});

export const subsidySchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'id must be a lowercase slug'),
    name: z.string().min(1),
    agency: z.string().min(1),
    category: z.enum(CATEGORIES),
    sourceUrl: z
      .string()
      .url()
      .refine((u) => /^https?:\/\//i.test(u), 'sourceUrl must start with http:// or https://'),
    summary: z.string().min(10),
    amount: z.string().min(1),
    deadline: isoDate.nullable(),
    howToApply: z.string().min(1),
    eligibility: eligibilitySchema,
    lastVerified: isoDate,
    status: z.enum(['active', 'expired', 'needs-review']),
    evidence: z.array(evidenceSchema),
  })
  .superRefine((s, ctx) => {
    const e = s.eligibility;
    if (e.minAge !== undefined && e.maxAge !== undefined && e.minAge > e.maxAge) {
      ctx.addIssue({ code: 'custom', path: ['eligibility'], message: 'minAge must not exceed maxAge' });
    }
    if (s.status === 'needs-review') return;

    const needed: EvidenceField[] = ['amount'];
    if (s.deadline !== null) needed.push('deadline');
    if (e.minAge !== undefined) needed.push('minAge');
    if (e.maxAge !== undefined) needed.push('maxAge');
    if (e.counties !== undefined) needed.push('counties');
    if (e.statuses !== undefined) needed.push('statuses');
    if (e.requiresChildren !== undefined) needed.push('requiresChildren');
    if (e.requiresRenting !== undefined) needed.push('requiresRenting');
    if (e.incomeBands !== undefined) needed.push('incomeBands');

    const have = new Set(s.evidence.map((x) => x.field));
    for (const field of needed) {
      if (!have.has(field)) {
        ctx.addIssue({ code: 'custom', path: ['evidence'], message: `missing evidence for "${field}"` });
      }
    }
  });
export type Subsidy = z.infer<typeof subsidySchema>;
