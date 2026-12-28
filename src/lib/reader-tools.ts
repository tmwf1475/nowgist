import { sitePrefix } from './guides-href';
import { t, type Locale } from './i18n';
import { birthCompareLink, planLinks, type NavLink } from './nav';
import type { SearchEntry } from './search';
import { toolsFor, toolHref } from './tools';

export function readerTools(locale: Locale, planIds: readonly string[]) {
  const links = new Map<string, NavLink>();
  for (const { id } of toolsFor(locale)) {
    const item = t(locale).tools.items[id]!;
    links.set(id, { label: item.name, desc: item.desc, href: toolHref(id, locale) });
  }
  links.set('birth-compare', birthCompareLink(locale));
  const plans = planLinks(locale);
  for (const id of planIds) if (plans[id]) links.set(id, plans[id]);
  links.set('check', { label: locale === 'en' ? 'Subsidy eligibility check' : '補助資格檢查',
    desc: locale === 'en' ? 'Find subsidies that may fit your circumstances.' : '依照你的情況，找出可能符合的補助。', href: `${sitePrefix(locale)}/check/` });
  return links;
}

export function toolEntries(locale: Locale, planIds: readonly string[]): SearchEntry[] {
  const aliases: Record<string, string[]> = locale === 'en' ? {
    'laid-off': ['job loss', 'layoff'], birth: ['newborn', 'pregnancy'], check: ['benefits'],
  } : {
    'laid-off': ['失業時間軸', '資遣期限'], birth: ['新生兒', '小孩出生', '生育時間軸'],
    'annual-leave': ['特休試算'], overtime: ['加班費試算'], severance: ['資遣費試算'], check: ['查補助'],
  };
  return [...readerTools(locale, planIds)].map(([id, link]) => ({
    type: 'tool', category: 'tool', id, name: link.label, summary: link.desc ?? '',
    url: link.href, agency: '', counties: [], keywords: aliases[id] ?? [],
  }));
}

/** Only suggest actions that apply to the current topic. */
export function nextSteps(slug: string, subsidy = false): string[] {
  if (/birth-subsidy|birth-grant|newborn|childcare-|childrearing|maternity|parental-leave|pregnancy-work/.test(slug)) return ['birth', 'birth-compare', 'maternity-benefits', 'check'];
  if (/unemploy|laid-off|reemployment|severance|dismissal|resign-notice|unpaid-wage/.test(slug)) return ['severance', 'unemployment-benefit', 'laid-off', 'annual-leave'];
  if (/overtime|leave-planning|taiwan-leave-days|holidays-2027/.test(slug)) return ['annual-leave', 'overtime'];
  if (/home-loan|housing-loan/.test(slug)) return ['loan', 'check'];
  if (subsidy || /rent-subsidy|long-term-care|sickness-benefit/.test(slug)) return ['check'];
  return [];
}
