import { join } from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { CATEGORY_LABELS } from '../src/lib/labels';
import { loadSubsidies } from '../src/lib/load';
import { COUNTY_SLUGS } from '../src/lib/nav';
import { FEATURED_LIMIT, TOOLS, toolHref, toolsFor } from '../src/lib/tools';
import { COUNTIES } from '../src/lib/schema';
import { byCategory, byCounty } from '../src/lib/browse';
import { loadPlans } from '../src/lib/plans';
import { loadGuides } from '../src/lib/guides';
import { guidesFor, plansFor, subsidiesFor } from '../src/lib/localized';
import { hubPaths } from '../src/lib/guide-taxonomy';
import { sitemapProblems, englishPageProblems, sitemapLocs, checkFormIsInert, planFormsAreInert, findBrokenLinks, homeToolCardProblems, toolFormsAreInert, toolsIndexProblems, missingExtraPages, missingNoindex, missingPages, splitByEmpty, subsidyPageProblems, unexpectedNoindex } from '../src/lib/smoke';

import astroConfig from '../astro.config.mjs';
const astroSite = astroConfig.site as string;
const distDir = process.argv[2] ?? 'dist';
const all = loadSubsidies();
const plans = loadPlans();
const ids = all.map((s) => s.id);

const missing = missingPages(distDir, ids);
const broken = findBrokenLinks(distDir);
// a missing check page is already reported by missingPages
const inert = missing.includes('zh-tw/check/index.html') ? [] : checkFormIsInert(distDir);

const extra = [
  'zh-tw/search/index.html',
  'zh-tw/search-index.json',
  'zh-tw/subsidies/index.html',
  ...plans.map((p) => `zh-tw/plan/${p.id}/index.html`),
  'zh-tw/guides/index.html',
  ...hubPaths(loadGuides()).map((h) => `${h.slice(1)}index.html`),
  ...loadGuides().map((g) => `zh-tw/guides/${g.slug}/index.html`),
  'zh-tw/tools/index.html',
  'zh-tw/tools/birth-compare/index.html',
  ...TOOLS.filter((x) => x.locales.includes('zh')).map((x) => `zh-tw/tools/${x.id}/index.html`),
  'en/index.html',
  'en/tools/index.html',
  ...TOOLS.filter((x) => x.locales.includes('en')).map((x) => `en/tools/${x.id}/index.html`),
  ...Object.keys(CATEGORY_LABELS).map((k) => `zh-tw/category/${k}/index.html`),
  ...COUNTIES.map((c) => `zh-tw/county/${COUNTY_SLUGS[c]}/index.html`),
];
// English builds exactly what has an up-to-date translation.
const enSubsidies = subsidiesFor('en');
const enPlans = plansFor('en').map((p) => p.id);
const enGuides = guidesFor('en');
extra.push(
  'en/search/index.html', 'en/search-index.json', 'en/check/index.html', 'en/subsidies/index.html', 'en/guides/index.html',
  'en/tools/birth-compare/index.html',
  ...enSubsidies.map((s) => `en/subsidies/${s.id}/index.html`),
  ...enPlans.map((id) => `en/plan/${id}/index.html`),
  ...hubPaths(enGuides, 'en').map((h) => `${h.slice(1)}index.html`),
  ...enGuides.map((g) => `en/guides/${g.slug}/index.html`),
  ...Object.keys(CATEGORY_LABELS).map((k) => `en/category/${k}/index.html`),
  ...COUNTIES.map((c) => `en/county/${COUNTY_SLUGS[c]}/index.html`),
);
const missingExtra = missingExtraPages(distDir, extra);
const enEmpty = splitByEmpty([
  ...Object.keys(CATEGORY_LABELS).map((k) => ({ file: `en/category/${k}/index.html`, count: byCategory(enSubsidies, k).length })),
  ...COUNTIES.map((c) => ({ file: `en/county/${COUNTY_SLUGS[c]}/index.html`, count: byCounty(enSubsidies, c).length })),
]);
const { empty, filled } = splitByEmpty([
  ...Object.keys(CATEGORY_LABELS).map((k) => ({ file: `zh-tw/category/${k}/index.html`, count: byCategory(all, k).length })),
  ...COUNTIES.map((c) => ({ file: `zh-tw/county/${COUNTY_SLUGS[c]}/index.html`, count: byCounty(all, c).length })),
]);
// Every indexable page carries exactly one canonical link.
const canonicalBad = readdirSync(distDir, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.html'))
  .flatMap((f) => {
    const html = readFileSync(join(distDir, f), 'utf8');
    if (/<meta name="robots" content="[^"]*noindex/.test(html) || f === '404.html') return [];
    const n = html.match(/<link rel="canonical"/g)?.length ?? 0;
    return n === 1 ? [] : [`${f}: expected 1 canonical link, found ${n}`];
  });
const noindexBad = [
  ...missingNoindex(distDir, ['zh-tw/search/index.html', 'en/search/index.html', ...empty, ...enEmpty.empty]),
  ...unexpectedNoindex(distDir, [...filled, ...enEmpty.filled]),
];

for (const p of missing) console.error(`✗ missing page: ${p}`);
for (const p of missingExtra) console.error(`✗ missing page: ${p}`);
for (const b of broken) console.error(`✗ broken link: ${b}`);
for (const p of inert) console.error(`✗ ${p}`);
const planInert = [
  ...planFormsAreInert(distDir, plans.map((p) => p.id)),
  ...planFormsAreInert(distDir, enPlans, 'en'),
  ...checkFormIsInert(distDir, 'en'),
];
for (const p of planInert) console.error(`✗ ${p}`);
for (const p of noindexBad) console.error(`✗ ${p}`);
for (const p of canonicalBad) console.error(`✗ ${p}`);
const siteProblems = sitemapProblems(distDir, ids, process.env.SITE_URL ?? astroSite);
for (const p of siteProblems) console.error(`✗ ${p}`);
const siteXml = existsSync(`${distDir}/sitemap.xml`) ? sitemapLocs(readFileSync(`${distDir}/sitemap.xml`, 'utf8')) : [];
const siteBase = process.env.SITE_URL ?? astroSite;
const sitemapToolBad = (['zh', 'en'] as const).flatMap((l) => toolsFor(l).map((x) => new URL(toolHref(x.id, l), siteBase).href))
  .filter((u) => !siteXml.includes(u)).map((u) => `sitemap.xml must list tool page ${u}`);
const toolPageBad = [
  ...toolFormsAreInert(distDir, [
    ...toolsFor('zh').map((x) => `zh-tw/tools/${x.id}/index.html`),
    ...toolsFor('en').map((x) => `en/tools/${x.id}/index.html`),
  ]),
  ...sitemapToolBad,
  ...toolsIndexProblems(distDir, 'zh-tw/tools/index.html', [...toolsFor('zh').map((x) => toolHref(x.id, 'zh')), '/zh-tw/tools/birth-compare/']),
  ...toolsIndexProblems(distDir, 'en/tools/index.html', [...toolsFor('en').map((x) => toolHref(x.id, 'en')), '/en/tools/birth-compare/']),
  ...homeToolCardProblems(distDir, 'zh-tw/index.html', '/zh-tw/tools/', FEATURED_LIMIT, ['/zh-tw/tools/birth-compare/']),
  ...homeToolCardProblems(distDir, 'en/index.html', '/en/tools/', FEATURED_LIMIT, ['/en/tools/birth-compare/']),
];
for (const p of toolPageBad) console.error(`✗ ${p}`);
const enBad = englishPageProblems(distDir);
for (const p of enBad) console.error(`✗ ${p}`);
const subsidyBad = subsidyPageProblems(distDir, ids);
for (const p of subsidyBad) console.error(`✗ ${p}`);

if (missing.length > 0 || missingExtra.length > 0 || broken.length > 0 || inert.length > 0 || planInert.length > 0 || noindexBad.length > 0 || canonicalBad.length > 0 || siteProblems.length > 0 || toolPageBad.length > 0 || enBad.length > 0 || subsidyBad.length > 0) process.exit(1);
console.log(`✓ ${distDir}: ${ids.length} subsidy pages, all required pages present, no broken internal links`);
