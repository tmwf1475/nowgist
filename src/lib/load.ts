import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isExpired, isStale, today } from './dates';
import { subsidySchema, type Subsidy } from './schema';

export interface SubsidyView extends Subsidy {
  expired: boolean;
  stale: boolean;
}

export function loadSubsidies(
  dir: string = process.env.DATA_DIR ?? 'data/subsidies',
  now: string = today(),
): SubsidyView[] {
  if (!existsSync(dir)) return [];
  const views: SubsidyView[] = [];
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const raw = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const s = subsidySchema.parse(raw); // 無效就丟錯，建置失敗
    if (`${s.id}.json` !== file) {
      throw new Error(`${file}: id "${s.id}" must match the filename (expected ${s.id}.json); ids must be unique`);
    }
    if (s.status === 'needs-review') continue;
    views.push({
      ...s,
      expired: s.status === 'expired' || isExpired(s.deadline, now),
      stale: isStale(s.lastVerified, now),
    });
  }
  return views;
}
