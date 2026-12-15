// Diagrams (flow, timeline, comparison) drawn on guide and subsidy pages. Each file holds both
// languages and the hash of the article it was written from: change the article and the diagram is
// hidden until it is redone. A number may appear in a diagram only if the article already has it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';
import { sourceHash } from './en-content';
import { lost } from './numbers';

export type VisualKind = 'guides' | 'subsidies';

const side = z.object({ title: z.string().min(1), items: z.array(z.tuple([z.string().min(1), z.string()])).min(2).max(8) });
const visual = z
  .object({ type: z.enum(['flow', 'timeline', 'compare']), zh: side, en: side, values: z.array(z.number().nonnegative()).optional() })
  .strict();
const file = z.object({ source: z.string(), visuals: z.array(visual).min(1).max(3) }).strict();
export type Visual = z.infer<typeof visual>;

export const visualPath = (kind: VisualKind, id: string) => join(process.env.VISUALS_DIR ?? 'data/visuals', kind, `${id}.json`);
const readArticle = (kind: VisualKind, id: string): Record<string, unknown> | null => {
  const path = join('data', kind, `${id}.json`);
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : null;
};
export const articleHash = (kind: VisualKind, article: unknown) => sourceHash(kind, article);

/** Every number the article states, in the forms a diagram may repeat it. */
function articleNumbers(article: unknown): Set<number> {
  const text = JSON.stringify(article).replace(/https?:\/\/[^"\s]+/g, ' ').replace(/(\d),(?=\d{3})/g, '$1').replace(/万/g, '萬');
  const out = new Set<number>([1]);
  for (const [, digits, unit] of text.matchAll(/(\d+(?:\.\d+)?)\s*(萬|億|千)?/g)) {
    const n = Number(digits);
    out.add(n);
    if (unit) out.add(Math.round(n * { 萬: 10_000, 億: 100_000_000, 千: 1000 }[unit as '萬' | '億' | '千']));
  }
  for (const [, wan, tail] of text.matchAll(/(\d+)\s*萬\s*(\d+)/g)) out.add(Number(wan) * 10_000 + Number(tail));
  return out;
}

const numbersIn = (s: string) =>
  [...s.replace(/(\d),(?=\d{3})/g, '$1').matchAll(/(\d+(?:\.\d+)?)\s*(萬|億)?/g)].map(([, d, u]) => Number(d) * (u === '萬' ? 10_000 : u === '億' ? 100_000_000 : 1));
const words = (v: Visual['zh']) => [v.title, ...v.items.flat()];

/** Everything wrong with one diagram file; empty when it can be published. */
export function visualProblems(kind: VisualKind, id: string): string[] {
  const article = readArticle(kind, id);
  if (!article) return [`no article ${kind}/${id}`];
  const path = visualPath(kind, id);
  if (!existsSync(path)) return ['no diagram file'];
  const parsed = file.safeParse(JSON.parse(readFileSync(path, 'utf8')));
  if (!parsed.success) return parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  const out: string[] = [];
  if (parsed.data.source !== articleHash(kind, article)) out.push('out of date: the article changed (run stamp after checking it)');
  const known = articleNumbers(article);
  parsed.data.visuals.forEach((v, i) => {
    const at = `visual ${i + 1}`;
    if (v.zh.items.length !== v.en.items.length) out.push(`${at}: zh and en have different numbers of items`);
    if (v.values && (v.type !== 'compare' || v.values.length !== v.zh.items.length)) out.push(`${at}: values is for compare only, one per item`);
    for (const n of [...words(v.zh).flatMap(numbersIn), ...(v.values ?? [])]) if (!known.has(n)) out.push(`${at}: the article has no number ${n}`);
    words(v.zh).forEach((text, j) => {
      const missing = lost(text, words(v.en)[j] ?? '');
      if (missing.length) out.push(`${at}: English lacks ${missing.join(' ')} from "${text}"`);
    });
    if (/\p{Script=Han}/u.test(words(v.en).join(''))) out.push(`${at}: Chinese characters in en`);
    for (const [head] of v.zh.items) if (head.length > 30) out.push(`${at}: zh heading over 30 characters: ${head}`);
    for (const [, text] of v.zh.items) if (text.length > 80) out.push(`${at}: zh text over 80 characters`);
    for (const [head] of v.en.items) if (head.length > 60) out.push(`${at}: en heading over 60 characters: ${head}`);
    for (const [, text] of v.en.items) if (text.length > 180) out.push(`${at}: en text over 180 characters`);
  });
  return [...new Set(out)];
}

/** The diagrams to draw on a page; none when the file is missing or older than the article. */
export function loadVisuals(kind: VisualKind, id: string): Visual[] {
  const article = readArticle(kind, id);
  const path = visualPath(kind, id);
  if (!article || !existsSync(path)) return [];
  const data = file.parse(JSON.parse(readFileSync(path, 'utf8')));
  return data.source === articleHash(kind, article) ? data.visuals : [];
}
