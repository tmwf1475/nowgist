import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { subsidySchema } from './schema';

export interface Failure {
  file: string;
  errors: string[];
}

export function validateDir(dir: string): Failure[] {
  if (!existsSync(dir)) return [];
  const failures: Failure[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (e) {
      failures.push({ file, errors: [`invalid JSON: ${(e as Error).message}`] });
      continue;
    }
    const result = subsidySchema.safeParse(raw);
    if (!result.success) {
      failures.push({
        file,
        errors: result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
      });
      continue;
    }
    if (`${result.data.id}.json` !== file) {
      failures.push({ file, errors: [`id "${result.data.id}" must match filename`] });
    }
  }
  return failures;
}
