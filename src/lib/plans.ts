import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { planSchema, type Plan } from './plan-schema';
import type { Failure } from './validate';

export function subsidyIdsIn(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -'.json'.length));
}

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
}

export function validatePlansDir(dir: string, subsidyIds: string[]): Failure[] {
  if (!existsSync(dir)) return [];
  const known = new Set(subsidyIds);
  const failures: Failure[] = [];
  for (const file of jsonFiles(dir)) {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    } catch (e) {
      failures.push({ file, errors: [`invalid JSON: ${(e as Error).message}`] });
      continue;
    }
    const result = planSchema.safeParse(raw);
    if (!result.success) {
      failures.push({
        file,
        errors: result.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
      });
      continue;
    }
    const errors: string[] = [];
    if (`${result.data.id}.json` !== file) errors.push(`id "${result.data.id}" must match filename`);
    for (const s of result.data.steps) {
      if (s.subsidyId && !known.has(s.subsidyId)) {
        errors.push(`step "${s.id}": subsidyId "${s.subsidyId}" has no file in the subsidies directory`);
      }
    }
    if (errors.length > 0) failures.push({ file, errors });
  }
  return failures;
}

export function loadPlans(
  dir: string = process.env.PLANS_DIR ?? 'data/plans',
  subsidyDir: string = process.env.DATA_DIR ?? 'data/subsidies',
): Plan[] {
  if (!existsSync(dir)) return [];
  const failures = validatePlansDir(dir, subsidyIdsIn(subsidyDir));
  if (failures.length > 0) {
    throw new Error(failures.map((f) => `${f.file}: ${f.errors.join('; ')}`).join('\n'));
  }
  return jsonFiles(dir).map((f) => planSchema.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))));
}
