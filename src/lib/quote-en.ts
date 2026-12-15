// English reading of the official quotes. The original wording stays on the page, folded away,
// because it is the evidence. Build-time only: client scripts receive the few entries they need.
import quotes from '../../data/en-quotes.json';

const all = quotes as Record<string, string>;

export const quoteEn = (quote: string): string | undefined => all[quote];

export const quoteMap = (list: readonly string[]): Record<string, string> =>
  Object.fromEntries(list.flatMap((q) => (all[q] ? [[q, all[q]]] : [])));
