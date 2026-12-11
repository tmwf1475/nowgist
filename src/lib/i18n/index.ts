import { en } from './en';
import { zh, type Strings } from './zh';

export type { Strings };
export type Locale = 'zh' | 'en';
export const LOCALES: Locale[] = ['zh', 'en'];

export function t(locale: Locale): Strings {
  return locale === 'en' ? en : zh;
}

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) throw new Error(`fmt: missing variable "${name}"`);
    return String(vars[name]);
  });
}

export function htmlLang(locale: Locale): string {
  return locale === 'en' ? 'en' : 'zh-Hant-TW';
}

export function formatMoney(n: number, locale: Locale): string {
  return locale === 'en' ? `NT$ ${n.toLocaleString('en-US')}` : `${n.toLocaleString('zh-TW')} 元`;
}

const SHARED = new Set(['/', '/about/', '/privacy/']);
const TOOL_SLUGS = ['annual-leave', 'severance', 'overtime'];

function mapPrefix(pathname: string, from: string, to: string): string | null {
  if (!pathname.startsWith(from)) return null;
  const rest = pathname.slice(from.length);
  if (rest === '' || rest === 'tools/') return `${to}${rest}`;
  const m = /^tools\/([^/]+)\/$/.exec(rest);
  return m && TOOL_SLUGS.includes(m[1]!) ? `${to}${rest}` : null;
}

/** Counterpart URL in the other locale, or null when none exists. */
export function altPath(pathname: string, to: Locale): string | null {
  if (SHARED.has(pathname)) return pathname;
  return to === 'en' ? mapPrefix(pathname, '/zh-tw/', '/en/') : mapPrefix(pathname, '/en/', '/zh-tw/');
}
