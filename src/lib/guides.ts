import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { guideSchema, type Guide } from './guide-schema';
import type { Failure } from './validate';

export const guideHref = (slug: string) => `/zh-tw/guides/${slug}/`;

const files = (dir: string) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).sort() : []);

function read(dir: string): { guides: Guide[]; failures: Failure[] } {
  const guides: Guide[] = [];
  const failures: Failure[] = [];
  for (const file of files(dir)) {
    try {
      const parsed = guideSchema.safeParse(JSON.parse(readFileSync(join(dir, file), 'utf8')));
      if (!parsed.success) {
        failures.push({ file, errors: parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`) });
      } else if (`${parsed.data.slug}.json` !== file) {
        failures.push({ file, errors: [`slug "${parsed.data.slug}" must match filename`] });
      } else guides.push(parsed.data);
    } catch (e) {
      failures.push({ file, errors: [`invalid JSON: ${(e as Error).message}`] });
    }
  }
  const known = new Set(guides.map((g) => g.slug));
  for (const g of guides) {
    const missing = g.related.filter((r) => !known.has(r));
    if (missing.length) failures.push({ file: `${g.slug}.json`, errors: missing.map((r) => `related guide "${r}" does not exist`) });
  }
  return { guides, failures };
}

export const validateGuidesDir = (dir: string): Failure[] => read(dir).failures;

/** All guides, newest check date first. Throws on an invalid file. */
export function loadGuides(dir: string = process.env.GUIDES_DIR ?? 'data/guides'): Guide[] {
  const { guides, failures } = read(dir);
  if (failures.length) throw new Error(failures.map((f) => `${f.file}: ${f.errors.join('; ')}`).join('\n'));
  return guides.sort((a, b) => b.checked.localeCompare(a.checked) || a.slug.localeCompare(b.slug));
}
