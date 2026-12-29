import { en } from './en';
import { zh, type Strings } from './zh';
import { TOOLS } from '../tools';

export type { Strings };
import type { Locale } from './format';
export type { Locale };
export { fmt, plural, jsonForScript, htmlLang, formatMoney } from './format';
export const LOCALES: Locale[] = ['zh', 'en'];

export function t(locale: Locale): Strings {
  return locale === 'en' ? en : zh;
}

const SHARED = new Set<string>();
// The Chinese About and Privacy pages keep their original addresses; the English ones sit under /en/.
const FIXED: [zh: string, en: string][] = [['/', '/en/'], ['/about/', '/en/about/'], ['/privacy/', '/en/privacy/']];
const TOOL_SLUGS = TOOLS.filter((x) => x.locales.includes('zh') && x.locales.includes('en')).map((x) => x.id);

// Data pages share their ids across languages, so the path after the prefix is the same.
// A page whose translation is missing passes noAlternate to Base instead.
const CONTENT_PATHS = [
  /^$/, /^tools\/$/, /^tools\/birth-compare\/$/, /^check\/$/, /^search\/$/,
  /^life\/$/, /^guides\/$/, /^guides\/[^/]+\/$/, /^guides\/(destination|topic)\/[^/]+\/$/,
  /^subsidies\/$/, /^(subsidies|category|county|plan|journeys)\/[^/]+\/$/,
];

function mapPrefix(pathname: string, from: string, to: string): string | null {
  if (!pathname.startsWith(from)) return null;
  const rest = pathname.slice(from.length);
  if (CONTENT_PATHS.some((p) => p.test(rest))) return `${to}${rest}`;
  const m = /^tools\/([^/]+)\/$/.exec(rest);
  return m && TOOL_SLUGS.includes(m[1]!) ? `${to}${rest}` : null;
}

/** Counterpart URL in the other locale, or null when none exists. */
export function altPath(pathname: string, to: Locale): string | null {
  if (SHARED.has(pathname)) return pathname;
  const fixed = FIXED.find((p) => p.includes(pathname));
  if (fixed) return to === 'en' ? fixed[1] : fixed[0];
  return to === 'en' ? mapPrefix(pathname, '/zh-tw/', '/en/') : mapPrefix(pathname, '/en/', '/zh-tw/');
}

/** Gates the language switcher and en hreflang; true now that the /en/ pages exist. */
export const EN_PAGES_READY = true;

/** Language-switcher target (the other language), or null when no switcher should render. */
export function switchTarget(pathname: string, current: Locale, ready: boolean): { locale: Locale; href: string } | null {
  if (!ready || SHARED.has(pathname)) return null;
  const other: Locale = current === 'zh' ? 'en' : 'zh';
  return { locale: other, href: altPath(pathname, other) ?? (other === 'en' ? '/en/' : '/') };
}
