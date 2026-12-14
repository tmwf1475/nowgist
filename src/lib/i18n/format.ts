// Dictionary-free helpers. Client scripts import from here so the zh/en dictionaries and the tool registry stay out of their bundles.
// Do not import zh.ts, en.ts or tools.ts here (tests/i18n-format.test.ts enforces it).

export type Locale = 'zh' | 'en';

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
