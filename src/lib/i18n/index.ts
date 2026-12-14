import { en } from './en';
import { zh, type Strings } from './zh';
import { TOOLS } from '../tools';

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

/** English plural: one when n is exactly 1, otherwise other. Chinese strings pass the same word for both. */
export function plural(n: number, one: string, other: string): string {
  return n === 1 ? one : other;
}

/** JSON for an inline <script type="application/json">: escapes characters that could end or confuse the script element. */
export function jsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/[<>&\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

export function htmlLang(locale: Locale): string {
  return locale === 'en' ? 'en' : 'zh-Hant-TW';
}

/** Money with thousands separators; `maxFractionDigits` caps decimals (trailing zeros are never shown). */
export function formatMoney(n: number, locale: Locale, maxFractionDigits?: number): string {
  const o: Intl.NumberFormatOptions | undefined = maxFractionDigits === undefined ? undefined : { maximumFractionDigits: maxFractionDigits };
  return locale === 'en' ? `NT$ ${n.toLocaleString('en-US', o)}` : `${n.toLocaleString('zh-TW', o)} 元`;
}

const SHARED = new Set(['/', '/about/', '/privacy/']);
const TOOL_SLUGS = TOOLS.filter((x) => x.locales.includes('zh') && x.locales.includes('en')).map((x) => x.id);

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

/** Gates the language switcher and en hreflang; true now that the /en/ pages exist. */
export const EN_PAGES_READY = true;

/** Language-switcher target (the other language), or null when no switcher should render. */
export function switchTarget(pathname: string, current: Locale, ready: boolean): { locale: Locale; href: string } | null {
  if (!ready || SHARED.has(pathname)) return null;
  const other: Locale = current === 'zh' ? 'en' : 'zh';
  return { locale: other, href: altPath(pathname, other) ?? (other === 'en' ? '/en/' : '/zh-tw/') };
}
