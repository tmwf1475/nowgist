import { z } from 'zod';
import { COUNTIES, INCOME_BANDS, isoDate } from './schema';

export const ROLES = ['mother', 'father'] as const;
export const INSURANCES = ['labor', 'civil', 'military', 'farmer', 'other'] as const;
export const ANCHORS = ['dueDate', 'birthDate', 'separationDate', 'withdrawalDate', 'dismissalDate'] as const;
export const UNITS = ['days', 'weeks', 'months'] as const;

export type Role = (typeof ROLES)[number];
export type Insurance = (typeof INSURANCES)[number];
export type Anchor = (typeof ANCHORS)[number];

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a lowercase slug');
const httpUrl = z
  .string()
  .url()
  .refine((u) => /^https?:\/\//i.test(u), 'must start with http:// or https://');

const timingSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({
    kind: z.literal('dated'),
    anchor: z.enum(ANCHORS),
    offset: z.object({
      amount: z.number().int().min(0).max(1200),
      unit: z.enum(UNITS),
      direction: z.enum(['before', 'after']),
    }),
    bound: z.enum(['deadline', 'opens']),
  }),
]);

const nonEmpty = <T extends z.ZodType>(t: T) => z.array(t).min(1, 'a filter must list at least one value or be omitted').optional();

const appliesToSchema = z.object({
  roles: nonEmpty(z.enum(ROLES)),
  insurance: nonEmpty(z.enum(INSURANCES)),
  counties: nonEmpty(z.enum(COUNTIES)),
  incomeBands: nonEmpty(z.enum(INCOME_BANDS)),
});

export const stepSchema = z
  .object({
    id: slug,
    title: z.string().min(1),
    summary: z.string().min(10),
    phase: slug,
    subsidyId: slug.optional(),
    appliesTo: appliesToSchema.optional(),
    timing: timingSchema,
    evidence: z.object({ quote: z.string().min(4), sourceUrl: httpUrl }).optional(),
    lastVerified: isoDate,
  })
  .superRefine((s, ctx) => {
    if (s.timing.kind === 'dated' && !s.evidence) {
      ctx.addIssue({
        code: 'custom',
        path: ['evidence'],
        message: 'a dated step needs evidence (a verbatim quote and its source URL)',
      });
    }
  });

export const planSchema = z
  .object({
    id: slug,
    name: z.string().min(1),
    anchors: z.array(z.enum(ANCHORS)).min(1),
    phases: z.array(z.object({ id: slug, label: z.string().min(1) })).min(1),
    steps: z.array(stepSchema).min(1),
    // Text shown to the OTHER role. The key is the role of the partner being
    // described: `father` is shown to mothers (as 配偶（爸爸） info), `mother` to fathers.
    partnerNote: z.object({ mother: z.string().min(1).optional(), father: z.string().min(1).optional() }).optional(),
    // Things the plan deliberately does not cover; listed in the page footer.
    notCovered: z.array(z.string().min(1)).optional(),
  })
  .superRefine((p, ctx) => {
    const phaseIds = new Set<string>();
    p.phases.forEach((ph, i) => {
      if (phaseIds.has(ph.id)) ctx.addIssue({ code: 'custom', path: ['phases', i, 'id'], message: `duplicate phase id "${ph.id}"` });
      phaseIds.add(ph.id);
    });
    const stepIds = new Set<string>();
    p.steps.forEach((s, i) => {
      if (stepIds.has(s.id)) ctx.addIssue({ code: 'custom', path: ['steps', i, 'id'], message: `duplicate step id "${s.id}"` });
      stepIds.add(s.id);
      if (!phaseIds.has(s.phase)) ctx.addIssue({ code: 'custom', path: ['steps', i, 'phase'], message: `phase "${s.phase}" is not declared in phases` });
      if (s.timing.kind === 'dated' && !p.anchors.includes(s.timing.anchor)) {
        ctx.addIssue({ code: 'custom', path: ['steps', i, 'timing', 'anchor'], message: `anchor "${s.timing.anchor}" is not listed in the plan's anchors` });
      }
    });
  });

export type Plan = z.infer<typeof planSchema>;
export type PlanStep = z.infer<typeof stepSchema>;
