// Journey pages: an index that strings existing guides together in the order a traveller needs them.
// It adds no facts of its own; every title and summary line comes from the guide.
import { readdirSync, readFileSync } from 'node:fs';
import { z } from 'astro/zod';

const text = z.object({ title: z.string().min(1), description: z.string().min(1).max(120), intro: z.string().min(1) });
const journey = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  zh: text,
  en: text,
  stages: z.array(z.object({ zh: z.string().min(1), en: z.string().min(1), slugs: z.array(z.string()).min(1) })).min(2),
});
export type Journey = z.infer<typeof journey>;

export function loadJourneys(dir: string = process.env.JOURNEYS_DIR ?? 'data/journeys'): Journey[] {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => journey.parse(JSON.parse(readFileSync(`${dir}/${f}`, 'utf8'))));
}

export const journeysOf = (slug: string, all: Journey[] = loadJourneys()) => all.filter((j) => j.stages.some((s) => s.slugs.includes(slug)));
