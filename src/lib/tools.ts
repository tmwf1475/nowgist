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
  { id: 'shuttle-compare', group: 'travel', locales: ['zh', 'en'] },
  { id: 'trail-finder', group: 'travel', locales: ['zh', 'en'] },
  { id: 'taiwan-customs', group: 'travel', locales: ['zh', 'en'] },
  { id: 'japan-refund', group: 'travel', locales: ['zh', 'en'] },
  { id: 'atm-fees', group: 'travel', locales: ['zh', 'en'] },
  { id: 'trip-planner', group: 'travel', locales: ['zh', 'en'] },
  { id: 'paycheck', group: 'labor', locales: ['zh', 'en'] },
  { id: 'leave-planner', group: 'labor', locales: ['zh', 'en'] },
  { id: 'family-budget', group: 'life', locales: ['zh', 'en'] },
  { id: 'rent-support', group: 'life', locales: ['zh', 'en'] },
];

/** Homepage tool cards: priority order, at most FEATURED_LIMIT shown. Every id must be in TOOLS (tested). */
export const FEATURED_TOOL_IDS: string[] = [
  'paycheck', 'taiwan-customs', 'japan-refund', 'leave-planner', 'family-budget', 'rent-support', 'trip-planner',
];
export const FEATURED_LIMIT = 8;

export function featuredTools(locale: Locale): ToolDef[] {
  const avail = toolsFor(locale);
  return FEATURED_TOOL_IDS.flatMap((id) => avail.filter((x) => x.id === id)).slice(0, FEATURED_LIMIT);
}

/** Names of existing home Icon components. */
export type ToolIcon = 'calculator' | 'calendar' | 'clock' | 'compare' | 'map' | 'people' | 'source' | 'sparkle' | 'check';

const TOOL_ICONS: Record<string, ToolIcon> = {
  'taiwan-customs':'check', 'trip-planner':'map', 'japan-refund':'calculator', 'atm-fees':'compare',
  paycheck:'calculator', 'leave-planner':'calendar', 'family-budget':'people', 'rent-support':'compare',
  'annual-leave': 'calendar', severance: 'source', overtime: 'clock', 'unemployment-benefit': 'people', 'maternity-benefits': 'people',
  calculator: 'calculator', loan: 'compare', 'date-calc': 'calendar', 'roc-year': 'calendar', 'shuttle-compare': 'map', 'trail-finder': 'map',
  area: 'map', 'text-stats': 'source', 'image-convert': 'sparkle', 'qr-code': 'check', 'world-clock': 'clock',
};

export function iconFor(id: string): ToolIcon {
  return TOOL_ICONS[id] ?? 'calculator';
}

export function toolHref(id: string, locale: Locale): string {
  return `/${locale === 'en' ? 'en' : 'zh-tw'}/tools/${id}/`;
}

export function toolsFor(locale: Locale): ToolDef[] {
  return TOOLS.filter((x) => x.locales.includes(locale));
}
