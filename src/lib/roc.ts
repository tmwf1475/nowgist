import { isValidIsoDate } from './datecalc';

const OFFSET = 1911;

export type RocFormat = { ok: true; zh: string; en: string } | { ok: false; error: string; reason: 'invalid' | 'before-roc' };

export function rocToCe(r: number): number {
  return r + OFFSET;
}

/** Returns null for non-integer years and years before ROC year 1 (1912); 民國前 is not supported. */
export function ceToRoc(y: number): number | null {
  return Number.isInteger(y) && y - OFFSET >= 1 ? y - OFFSET : null;
}

export function formatRoc(iso: string): RocFormat {
  if (!isValidIsoDate(iso)) return { ok: false, error: 'invalid date', reason: 'invalid' };
  const [y, m, d] = iso.split('-').map(Number);
  const roc = ceToRoc(y);
  if (roc === null) return { ok: false, error: 'before ROC year 1 (民國前 not supported)', reason: 'before-roc' };
  return {
    ok: true,
    zh: `民國 ${roc} 年 ${m} 月 ${d} 日`,
    en: `ROC ${roc}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
  };
}
