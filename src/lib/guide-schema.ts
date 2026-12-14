import { z } from 'zod';
import { TOPIC_IDS } from './guide-taxonomy';
import { isoDate } from './schema';

const slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a lowercase slug');
const text = z.string().min(1);
const refs = z.array(slug).optional(); // source ids supporting this block

const block = z.discriminatedUnion('type', [
  z.object({ type: z.literal('p'), text, sources: refs }),
  z.object({ type: z.literal('warn'), text, sources: refs }),
  z.object({ type: z.literal('list'), items: z.array(text).min(1), ordered: z.boolean().optional(), sources: refs }),
  z.object({ type: z.literal('table'), head: z.array(text).min(2), rows: z.array(z.array(text)).min(1), sources: refs }),
]);
export type GuideBlock = z.infer<typeof block>;

export const guideSchema = z
  .object({
    slug,
    title: text,
    description: z.string().min(20).max(160),
    region: text,
    topic: z.enum(TOPIC_IDS).optional(),
    checked: isoDate,
    summary: z.array(text).min(2),
    sections: z.array(z.object({ heading: text, blocks: z.array(block).min(1) })).min(1),
    faq: z.array(z.object({ q: text, a: text, sources: refs })).default([]),
    sources: z
      .array(z.object({
        id: slug,
        name: text,
        url: z.string().url().refine((u) => u.startsWith('https://'), 'source url must be https'),
        official: z.boolean(),
        quotes: z.array(z.string().min(4)).min(1),
      }))
      .min(1),
    related: z.array(slug).default([]),
  })
  .superRefine((g, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message });
    const ids = new Set(g.sources.map((s) => s.id));
    const used = new Set<string>();
    for (const b of [...g.sections.flatMap((s) => s.blocks), ...g.faq]) {
      for (const id of b.sources ?? []) {
        used.add(id);
        if (!ids.has(id)) issue(`unknown source id "${id}"`);
      }
    }
    for (const id of ids) if (!used.has(id)) issue(`source "${id}" is never cited`);
    if (!g.sources.some((s) => s.official)) issue('at least one official source is required');
    for (const s of g.sections) {
      for (const b of s.blocks) {
        if (b.type === 'table' && b.rows.some((r) => r.length !== b.head.length)) issue(`table in "${s.heading}" has uneven rows`);
      }
    }
  });
export type Guide = z.infer<typeof guideSchema>;
