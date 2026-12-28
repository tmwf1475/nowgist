// getStaticPaths for the data pages, shared by the zh-tw and en route files.
import { destinationLabel, destinationOf, topicLabel, topicOf, travelOnly, usedDestinations, usedTopics } from './guide-taxonomy';
import type { Locale } from './i18n/format';
import { labels } from './labels';
import { guidesFor, hasEnglish, plansFor, subsidiesFor } from './localized';
import { loadGuides } from './guides';
import { loadSubsidies } from './load';
import { loadJourneys } from './journeys';
import { loadPlans } from './plans';
import { COUNTY_SLUGS } from './nav';
import { COUNTIES } from './schema';
import { buildSearchIndex } from './search';
import { toolEntries } from './reader-tools';
import { subsidyTitles, subsidyTitlesEn } from './seo';

/** ids of the items that have no counterpart page in the other language. */
function untranslated<T>(kind: 'guides' | 'subsidies' | 'plans', items: T[], id: (item: T) => string): Set<string> {
  return new Set(items.filter((item) => !hasEnglish(kind, id(item), item)).map(id));
}

export function guideRoutes(locale: Locale) {
  const planIds = plansFor(locale).map(p => p.id);
  const subsidies = new Map(subsidiesFor(locale).map(s => [s.id, s.name]));
  const applications: Record<string, string[]> = {
    'unemployment-benefit-how-to': ['unemployment-benefit','early-reemployment-bonus'],
    'unemployment-insurance-benefits-nhi-premium-subsidy': ['unemployed-nhi-premium-subsidy','unemployment-benefit'],
    'severance-pay-how-to': ['unemployment-benefit'],
    'newborn-checklist': ['birth-grant','labor-insurance-maternity-benefit','childcare-allowance-under-2'],
    'parental-leave-allowance-2027': ['parental-leave-allowance','labor-insurance-maternity-benefit'],
    'rent-subsidy-how-to': ['central-rent-subsidy-300b'],
    'labor-old-age-benefit': ['labor-insurance-old-age-benefit'],
  };
  const all = guidesFor(locale);
  const missing = untranslated('guides', loadGuides(), (g) => g.slug);
  return all.map((guide) => {
    const benefits = (applications[guide.slug] ?? [guide.slug]).filter(id => subsidies.has(id))
      .map(id => ({ id, name: subsidies.get(id)! }));
    return { params: { slug: guide.slug }, props: { guide, all, planIds, benefits, noAlternate: missing.has(guide.slug) } };
  });
}

export function destinationRoutes(locale: Locale) {
  const all = travelOnly(guidesFor(locale));
  const other = usedDestinations(guidesFor(locale === 'en' ? 'zh' : 'en')).map((d) => d.id);
  return usedDestinations(all).map((d) => ({
    params: { id: d.id },
    props: { name: destinationLabel(d, locale), guides: all.filter((g) => destinationOf(g.region).id === d.id), noAlternate: !other.includes(d.id) },
  }));
}

export function topicRoutes(locale: Locale) {
  const all = guidesFor(locale);
  const other = usedTopics(guidesFor(locale === 'en' ? 'zh' : 'en'));
  return usedTopics(all).map((t) => ({
    params: { id: t },
    props: { name: topicLabel(t, locale), guides: all.filter((g) => topicOf(g) === t), noAlternate: !other.includes(t) },
  }));
}

export function subsidyRoutes(locale: Locale) {
  const planIds = plansFor(locale).map(p => p.id);
  const all = subsidiesFor(locale);
  const titles = locale === 'en' ? subsidyTitlesEn(all) : subsidyTitles(all);
  const missing = untranslated('subsidies', loadSubsidies(), (s) => s.id);
  return all.map((s) => ({ params: { slug: s.id }, props: { s, planIds, title: titles.get(s.id)!, noAlternate: missing.has(s.id) } }));
}

export function categoryRoutes(locale: Locale) {
  return Object.keys(labels(locale).category).map((key) => ({ params: { key }, props: { category: key } }));
}

export function countyRoutes(_locale: Locale) {
  return COUNTIES.map((county) => ({ params: { slug: COUNTY_SLUGS[county] }, props: { county } }));
}

export function planRoutes(locale: Locale) {
  const subsidies = new Map(subsidiesFor(locale).map((s) => [s.id, s]));
  const missing = untranslated('plans', loadPlans(), (p) => p.id);
  return plansFor(locale).map((plan) => ({
    params: { id: plan.id },
    props: {
      plan,
      noAlternate: missing.has(plan.id),
      subsidies: Object.fromEntries(
        plan.steps.flatMap((s) => {
          const sub = s.subsidyId ? subsidies.get(s.subsidyId) : undefined;
          return sub ? [[sub.id, { name: sub.name, agency: sub.agency, amount: sub.amount }]] : [];
        }),
      ),
    },
  }));
}

export function journeyRoutes(locale: Locale) {
  const guides = guidesFor(locale);
  return loadJourneys().map((journey) => ({ params: { id: journey.id }, props: { journey, guides } }));
}

export function searchIndexResponse(locale: Locale): Response {
  const entries = buildSearchIndex(subsidiesFor(locale), guidesFor(locale), locale);
  entries.push(...toolEntries(locale, plansFor(locale).map(p => p.id)));
  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
