import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as cheerio from 'cheerio';
import { altPath } from './i18n';

function listHtml(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listHtml(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

export function findBrokenLinks(distDir: string): string[] {
  const broken: string[] = [];
  for (const file of listHtml(distDir)) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)[^"]*"/g)) {
      const path = m[1];
      if (path.startsWith('//')) continue;
      // trailingSlash: 'always' means a slashless path is only valid if it is a real file
      const ok = path.endsWith('/')
        ? existsSync(join(distDir, path, 'index.html'))
        : existsSync(join(distDir, path)) && statSync(join(distDir, path)).isFile();
      if (!ok) broken.push(`${relative(distDir, file)} -> ${path}`);
    }
  }
  return broken;
}

const REQUIRED = [
  'index.html',
  'about/index.html',
  'privacy/index.html',
  'zh-tw/index.html',
  'zh-tw/check/index.html',
];

export function missingPages(distDir: string, subsidyIds: string[]): string[] {
  const wanted = [...REQUIRED, ...subsidyIds.map((id) => `zh-tw/subsidies/${id}/index.html`)];
  return wanted.filter((p) => !existsSync(join(distDir, p)));
}

export function checkFormIsInert(distDir: string, lang = 'zh-tw'): string[] {
  const file = join(distDir, lang, 'check/index.html');
  if (!existsSync(file)) return [`check page missing: ${lang}/check/index.html`];
  // The header search form (data-search) legitimately has an enabled submit button.
  const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
  if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
    return [`check page submit button must be disabled in static HTML${lang === 'zh-tw' ? '' : ` (${lang})`}`];
  }
  return [];
}

export function missingExtraPages(distDir: string, paths: string[]): string[] {
  return paths.filter((p) => !existsSync(join(distDir, p)));
}

export function missingNoindex(distDir: string, files: string[]): string[] {
  const bad: string[] = [];
  for (const f of files) {
    const full = join(distDir, f);
    const html = existsSync(full) ? readFileSync(full, 'utf8') : '';
    if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html)) {
      bad.push(`${f} must carry <meta name="robots" content="noindex">`);
    }
  }
  return bad;
}

/** Pages whose subsidy list is empty must be noindex; pages with items must stay indexable. */
export function splitByEmpty(pages: { file: string; count: number }[]): { empty: string[]; filled: string[] } {
  return {
    empty: pages.filter((p) => p.count === 0).map((p) => p.file),
    filled: pages.filter((p) => p.count > 0).map((p) => p.file),
  };
}

export function unexpectedNoindex(distDir: string, files: string[]): string[] {
  const bad: string[] = [];
  for (const f of files) {
    const full = join(distDir, f);
    if (!existsSync(full)) continue;
    if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(readFileSync(full, 'utf8'))) {
      bad.push(`${f} has items and must not be noindex`);
    }
  }
  return bad;
}

export function planFormsAreInert(distDir: string, planIds: string[], lang = 'zh-tw'): string[] {
  const problems: string[] = [];
  for (const id of planIds) {
    const rel = `${lang}/plan/${id}/index.html`;
    const file = join(distDir, rel);
    if (!existsSync(file)) {
      problems.push(`plan page missing: ${rel}`);
      continue;
    }
    const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
    if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
      problems.push(`plan page ${rel}: submit button must be disabled in static HTML`);
    }
  }
  return problems;
}

const HREFLANG_PAIR = ['zh-Hant-TW', 'en'] as const;

/** Every built /en/ page: html lang="en", hreflang alternates pair up with the zh page pointing back, and no CJK in visible text outside the footer and lang="zh*" elements. */
export function englishPageProblems(distDir: string): string[] {
  const problems: string[] = [];
  const enDir = join(distDir, 'en');
  if (!existsSync(enDir)) return ['en/ directory missing'];
  const alternates = (file: string) => {
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    const map: Record<string, string> = {};
    $('link[rel="alternate"][hreflang]').each((_i, el) => { map[$(el).attr('hreflang')!] = $(el).attr('href')!; });
    return map;
  };
  const toFile = (href: string) => join(distDir, new URL(href, 'https://x.invalid').pathname, 'index.html');
  for (const file of listHtml(enDir)) {
    const rel = relative(distDir, file);
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    if ($('html').attr('lang') !== 'en') problems.push(`${rel}: <html lang> must be "en"`);
    // Text explicitly marked as another language (the language switcher and official quotations) is intentional.
    $('script, style, noscript, [lang^="zh"], [lang="ja"]').remove();
    const text = $('body').text();
    const han = /\p{Script=Han}/u.exec(text);
    if (han) problems.push(`${rel}: visible text contains CJK character "${han[0]}" outside the footer`);
    const alt = alternates(file);
    const self = '/' + rel.replace(/index\.html$/, '');
    const path = (href: string) => new URL(href, 'https://x.invalid').pathname;
    const expectedZh = altPath(self, 'zh');
    if (Object.keys(alt).length === 0) {
      if (expectedZh) problems.push(`${rel}: hreflang alternates missing (counterpart ${expectedZh} exists)`);
      continue;
    }
    for (const k of HREFLANG_PAIR) if (!alt[k]) problems.push(`${rel}: hreflang "${k}" missing`);
    if (alt['en'] && path(alt['en']) !== self) problems.push(`${rel}: own hreflang "en" entry ${alt['en']} must equal the page's own URL`);
    if (alt['zh-Hant-TW'] && expectedZh && path(alt['zh-Hant-TW']) !== expectedZh) problems.push(`${rel}: hreflang zh entry ${alt['zh-Hant-TW']} must be ${expectedZh}`);
    const zhHref = alt['zh-Hant-TW'];
    if (zhHref && alt['en']) {
      if (!existsSync(toFile(zhHref))) problems.push(`${rel}: hreflang zh page does not exist: ${zhHref}`);
      else {
        const back = alternates(toFile(zhHref));
        if (path(back['en'] ?? 'https://x.invalid/') !== self) problems.push(`${rel}: zh counterpart ${zhHref} does not point back to it`);
      }
    }
  }
  return problems;
}

export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'));
}

/** dist must hold 404.html (noindex), robots.txt (Sitemap line) and a sitemap.xml that lists the home page and every subsidy and only built, indexable pages. */
export function sitemapProblems(distDir: string, subsidyIds: string[], site: string): string[] {
  const problems: string[] = [];
  const base = new URL(site);
  const has = (f: string) => existsSync(join(distDir, f));
  if (!has('404.html')) problems.push('404.html missing');
  else problems.push(...missingNoindex(distDir, ['404.html']));
  if (!has('robots.txt')) problems.push('robots.txt missing');
  else if (!/^Sitemap: \S+\/sitemap\.xml$/m.test(readFileSync(join(distDir, 'robots.txt'), 'utf8'))) {
    problems.push('robots.txt must contain a "Sitemap: <host>/sitemap.xml" line');
  }
  if (!has('sitemap.xml')) return [...problems, 'sitemap.xml missing'];
  const locs = sitemapLocs(readFileSync(join(distDir, 'sitemap.xml'), 'utf8'));
  const set = new Set(locs);
  if (!set.has(new URL('/', base).href)) problems.push(`sitemap.xml must contain the home URL ${new URL('/', base).href}`);
  for (const id of subsidyIds) {
    const u = new URL(`/zh-tw/subsidies/${id}/`, base).href;
    if (!set.has(u)) problems.push(`sitemap.xml must list ${u}`);
  }
  for (const loc of locs) {
    const u = new URL(loc);
    if (u.origin !== base.origin) { problems.push(`sitemap.xml: ${loc} is not on ${base.origin}`); continue; }
    const file = join(distDir, u.pathname, 'index.html');
    if (!existsSync(file)) problems.push(`sitemap.xml: ${loc} is not a built page`);
    else if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(readFileSync(file, 'utf8'))) problems.push(`sitemap.xml: ${loc} is noindex`);
  }
  return problems;
}

/** Every tool page (paths relative to dist) has only disabled submit buttons in its static HTML, ignoring the header search form. */
export function toolFormsAreInert(distDir: string, files: string[]): string[] {
  const problems: string[] = [];
  for (const rel of files) {
    const file = join(distDir, rel);
    if (!existsSync(file)) { problems.push(`tool page missing: ${rel}`); continue; }
    const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
    if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
      problems.push(`tool page ${rel}: submit button must be disabled in static HTML`);
    }
  }
  return problems;
}

/** The tools index lists a link to every given tool page and renders no empty group heading. */
export function toolsIndexProblems(distDir: string, indexRel: string, toolHrefs: string[]): string[] {
  const file = join(distDir, indexRel);
  if (!existsSync(file)) return [`${indexRel}: missing`];
  const $ = cheerio.load(readFileSync(file, 'utf8'));
  const problems: string[] = [];
  const hrefs = new Set($('main a[href]').map((_i, a) => $(a).attr('href')).get());
  for (const h of toolHrefs) if (!hrefs.has(h)) problems.push(`${indexRel}: no link to ${h}`);
  $('main h2').each((_i, h) => {
    const section = $(h).closest('section');
    if (section.find('li a[href]').length === 0) problems.push(`${indexRel}: empty group heading "${$(h).text().trim()}"`);
  });
  return problems;
}

/** The home page tool band has between 1 and `max` tool cards and a link to the tools index. */
export function homeToolCardProblems(distDir: string, homeRel: string, indexHref: string, max: number, requiredHrefs: string[] = []): string[] {
  const file = join(distDir, homeRel);
  if (!existsSync(file)) return [`${homeRel}: missing`];
  const $ = cheerio.load(readFileSync(file, 'utf8'));
  const problems: string[] = [];
  const band = $('section#toolbox');
  const cards = band.find('li.card').length;
  if (band.length !== 1) return [`${homeRel}: expected one section#toolbox, found ${band.length}`];
  if (cards < 1 || cards > max) problems.push(`${homeRel}: ${cards} tool cards (expected 1 to ${max})`);
  for (const h of requiredHrefs) if (band.find(`a[href="${h}"]`).length === 0) problems.push(`${homeRel}: tool band must link to ${h}`);
  if (band.find(`.section-more a[href="${indexHref}"]`).length === 0) problems.push(`${homeRel}: missing "all tools" link to ${indexHref}`);
  return problems;
}

export const SUBSIDY_SECTIONS = ['誰能領', '領多少', '怎麼申請'] as const;

/** Every subsidy page has a unique title ending in "| NowGist", a non-empty meta description, a canonical link, and the 誰能領／領多少／怎麼申請 h2 headings in that order. */
export function subsidyPageProblems(distDir: string, subsidyIds: string[]): string[] {
  const problems: string[] = [];
  const titles = new Map<string, string>();
  for (const id of subsidyIds) {
    const rel = `zh-tw/subsidies/${id}/index.html`;
    const file = join(distDir, rel);
    if (!existsSync(file)) continue; // reported by missingPages
    const $ = cheerio.load(readFileSync(file, 'utf8'));
    const title = $('head title').text().trim();
    if (!title.endsWith('| NowGist')) problems.push(`${rel}: title "${title}" must end with "| NowGist"`);
    const other = titles.get(title);
    if (other) problems.push(`${rel}: title "${title}" duplicates ${other}`);
    else titles.set(title, rel);
    if (!($('meta[name="description"]').attr('content') ?? '').trim()) problems.push(`${rel}: empty meta description`);
    if ($('link[rel="canonical"]').length !== 1) problems.push(`${rel}: expected one canonical link`);
    const headings = $('main h2').map((_i, h) => $(h).text().trim()).get().filter((h) => (SUBSIDY_SECTIONS as readonly string[]).includes(h));
    if (headings.join('/') !== SUBSIDY_SECTIONS.join('/')) problems.push(`${rel}: h2 sections must be ${SUBSIDY_SECTIONS.join('、')} in order (found ${headings.join('、') || 'none'})`);
  }
  return problems;
}
