/** Kept apart from guides.ts so browser scripts can use it without pulling in node:fs. */
import type { Locale } from './i18n/format';

/** Root of one language's pages. */
export const sitePrefix = (locale: Locale = 'zh') => (locale === 'en' ? '/en' : '/zh-tw');

export const guideHref = (slug: string, locale: Locale = 'zh') => `${sitePrefix(locale)}/guides/${slug}/`;
