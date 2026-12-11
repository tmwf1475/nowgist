import type { Locale } from './i18n';

export type ToolGroup = 'labor' | 'life' | 'convert' | 'file' | 'travel';

/** Labels and descriptions live in i18n strings under tools.items.<id>.{name,desc}. */
export interface ToolDef { id: string; group: ToolGroup; locales: Locale[] }

export const TOOL_GROUP_ORDER: ToolGroup[] = ['labor', 'life', 'convert', 'file', 'travel'];

export const TOOLS: ToolDef[] = [
  { id: 'annual-leave', group: 'labor', locales: ['zh', 'en'] },
  { id: 'severance', group: 'labor', locales: ['zh', 'en'] },
  { id: 'overtime', group: 'labor', locales: ['zh', 'en'] },
  { id: 'unemployment-benefit', group: 'labor', locales: ['zh', 'en'] },
  { id: 'maternity-benefits', group: 'labor', locales: ['zh', 'en'] },
  { id: 'calculator', group: 'life', locales: ['zh', 'en'] },
  { id: 'loan', group: 'life', locales: ['zh', 'en'] },
  { id: 'date-calc', group: 'life', locales: ['zh', 'en'] },
  { id: 'roc-year', group: 'life', locales: ['zh', 'en'] },
  { id: 'area', group: 'convert', locales: ['zh', 'en'] },
  { id: 'text-stats', group: 'file', locales: ['zh', 'en'] },
  { id: 'image-convert', group: 'file', locales: ['zh', 'en'] },
  { id: 'qr-code', group: 'file', locales: ['zh', 'en'] },
  { id: 'world-clock', group: 'travel', locales: ['zh', 'en'] },
];

export function toolHref(id: string, locale: Locale): string {
  return `/${locale === 'en' ? 'en' : 'zh-tw'}/tools/${id}/`;
}

export function toolsFor(locale: Locale): ToolDef[] {
  return TOOLS.filter((x) => x.locales.includes(locale));
}
