import { MAIN_CITIES } from './nav';
import type { County } from './schema';
import type { SubsidyView } from './load';

export interface CompareRow {
  city: County; id: string; name: string; amount: string;
  howToApply: string; sourceUrl: string; lastVerified: string;
}

export function compareRows(all: SubsidyView[]): CompareRow[] {
  const rows: CompareRow[] = [];
  for (const city of MAIN_CITIES) {
    const s = all.find(
      (x) => !x.expired && x.id.endsWith('-birth-subsidy') && (x.eligibility.counties ?? []).includes(city),
    );
    if (s) rows.push({ city, id: s.id, name: s.name, amount: s.amount, howToApply: s.howToApply, sourceUrl: s.sourceUrl, lastVerified: s.lastVerified });
  }
  return rows;
}
