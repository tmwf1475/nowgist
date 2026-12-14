import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sitemapLocs, sitemapProblems, englishPageProblems, checkFormIsInert, planFormsAreInert, findBrokenLinks, homeToolCardProblems, toolFormsAreInert, toolsIndexProblems, missingExtraPages, missingNoindex, missingPages, splitByEmpty, subsidyPageProblems, unexpectedNoindex } from '../src/lib/smoke';

function site(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-dist-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

describe('findBrokenLinks', () => {
  it('passes when every internal link resolves', () => {
    const dir = site({
      'index.html': '<a href="/about/">a</a><link href="/favicon.svg"><a href="https://example.com/x">x</a>',
      'about/index.html': '<a href="/#top">home</a><a href="//cdn.example.com/x.js">cdn</a>',
      'favicon.svg': '<svg/>',
    });
    expect(findBrokenLinks(dir)).toEqual([]);
  });

  it('reports links to missing pages and files', () => {
    const dir = site({ 'index.html': '<a href="/nope/">n</a><img src="/missing.png">' });
    expect(findBrokenLinks(dir)).toEqual([
      'index.html -> /nope/',
      'index.html -> /missing.png',
    ]);
  });
});

describe('findBrokenLinks (directory and query handling)', () => {
  it('reports a slashless link that resolves to a directory', () => {
    const dir = site({ 'index.html': '<a href="/about">a</a>', 'about/index.html': '' });
    expect(findBrokenLinks(dir)).toEqual(['index.html -> /about']);
  });
  it('accepts a slashless link to an existing file', () => {
    const dir = site({ 'index.html': '<a href="/favicon.svg">f</a>', 'favicon.svg': '<svg/>' });
    expect(findBrokenLinks(dir)).toEqual([]);
  });
  it('ignores the query string when resolving', () => {
    const dir = site({ 'index.html': '<a href="/about/?x=1">a</a>', 'about/index.html': '' });
    expect(findBrokenLinks(dir)).toEqual([]);
  });
});

describe('missingPages', () => {
  const required = ['index.html', 'about/index.html', 'privacy/index.html', 'zh-tw/index.html', 'zh-tw/check/index.html'];
  it('lists absent required pages and subsidy detail pages', () => {
    const dir = site(Object.fromEntries(required.slice(0, 3).map((p) => [p, ''])));
    expect(missingPages(dir, ['sample-rent'])).toEqual([
      'zh-tw/index.html',
      'zh-tw/check/index.html',
      'zh-tw/subsidies/sample-rent/index.html',
    ]);
  });
  it('returns nothing when all pages exist', () => {
    const dir = site(Object.fromEntries([...required, 'zh-tw/subsidies/sample-rent/index.html'].map((p) => [p, ''])));
    expect(missingPages(dir, ['sample-rent'])).toEqual([]);
  });
});

describe('checkFormIsInert', () => {
  it('passes when the submit button is disabled in static HTML', () => {
    const dir = site({ 'zh-tw/check/index.html': '<form><button type="submit" disabled>go</button></form>' });
    expect(checkFormIsInert(dir)).toEqual([]);
  });
  it('passes when disabled comes before type or has attribute value', () => {
    const dir = site({ 'zh-tw/check/index.html': '<form><button class="x" disabled="" type="submit">go</button></form>' });
    expect(checkFormIsInert(dir)).toEqual([]);
  });
  it('reports an enabled submit button', () => {
    const dir = site({ 'zh-tw/check/index.html': '<form><button type="submit">go</button></form>' });
    expect(checkFormIsInert(dir)).toEqual(['check page submit button must be disabled in static HTML']);
  });
  it('ignores a data-search form but still requires the check submit to be disabled', () => {
    const search = '<form role="search" data-search><button type="submit">搜尋</button></form>';
    const ok = site({ 'zh-tw/check/index.html': `${search}<form><button type="submit" disabled>go</button></form>` });
    expect(checkFormIsInert(ok)).toEqual([]);
    const bad = site({ 'zh-tw/check/index.html': `${search}<form><button type="submit">go</button></form>` });
    expect(checkFormIsInert(bad)).toHaveLength(1);
  });
  it('reports a missing page', () => {
    const dir = site({ 'index.html': '' });
    expect(checkFormIsInert(dir)).toHaveLength(1);
  });
});

describe('missingExtraPages', () => {
  it('reports absent pages only', () => {
    const dir = site({ 'zh-tw/news/index.html': '' });
    expect(missingExtraPages(dir, ['zh-tw/news/index.html', 'zh-tw/search/index.html'])).toEqual(['zh-tw/search/index.html']);
  });
});

describe('missingNoindex', () => {
  it('reports pages without a noindex robots tag', () => {
    const dir = site({
      'zh-tw/news/index.html': '<meta name="robots" content="noindex">',
      'zh-tw/entertainment/index.html': '<html></html>',
    });
    expect(missingNoindex(dir, ['zh-tw/news/index.html', 'zh-tw/entertainment/index.html'])).toEqual([
      'zh-tw/entertainment/index.html must carry <meta name="robots" content="noindex">',
    ]);
  });
});

describe('splitByEmpty / unexpectedNoindex', () => {
  it('splits pages by item count', () => {
    expect(splitByEmpty([{ file: 'a', count: 0 }, { file: 'b', count: 2 }])).toEqual({ empty: ['a'], filled: ['b'] });
  });
  it('reports pages with items that are noindex', () => {
    const dir = site({ 'a/index.html': '<meta name="robots" content="noindex">', 'b/index.html': '<html></html>' });
    expect(unexpectedNoindex(dir, ['a/index.html', 'b/index.html'])).toEqual(['a/index.html has items and must not be noindex']);
  });
});

describe('planFormsAreInert', () => {
  const page = (button: string, header = '') => `<html>${header}<form id="plan-form">${button}</form></html>`;
  it('passes when the plan form submit button is disabled', () => {
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit" disabled>看時間軸</button>') });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([]);
  });
  it('fails when the submit button is enabled', () => {
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit">看時間軸</button>') });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([
      'plan page zh-tw/plan/sample-birth/index.html: submit button must be disabled in static HTML',
    ]);
  });
  it('fails when the plan page is missing', () => {
    const dir = site({});
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual(['plan page missing: zh-tw/plan/sample-birth/index.html']);
  });
  it('ignores the header search form', () => {
    const header = '<form data-search><button type="submit">搜尋</button></form>';
    const dir = site({ 'zh-tw/plan/sample-birth/index.html': page('<button type="submit" disabled>看時間軸</button>', header) });
    expect(planFormsAreInert(dir, ['sample-birth'])).toEqual([]);
  });
  it('checks nothing when there are no plans', () => {
    expect(planFormsAreInert(site({}), [])).toEqual([]);
  });
});

describe('englishPageProblems', () => {
  const alt = (zh: string, en: string) =>
    `<link rel="alternate" hreflang="zh-Hant-TW" href="https://x.test${zh}"><link rel="alternate" hreflang="en" href="https://x.test${en}">`;
  const page = (head: string, body: string, lang = 'en') => `<html lang="${lang}"><head>${head}</head><body><main>${body}</main><footer><span lang="en">NowGist is independent.</span> <span lang="zh-Hant-TW">本站為民間整理</span></footer></body></html>`;

  it('passes for a paired page with English-only body (CJK in footer allowed)', () => {
    const dir = site({
      'en/tools/x/index.html': page(alt('/zh-tw/tools/x/', '/en/tools/x/'), '<p>Hello</p>'),
      'zh-tw/tools/x/index.html': page(alt('/zh-tw/tools/x/', '/en/tools/x/'), '<p>你好</p>', 'zh-Hant-TW'),
      'en/index.html': page(alt('/zh-tw/', '/en/'), '<p>Home</p><a lang="zh-Hant-TW" href="/zh-tw/">中文</a>'),
      'zh-tw/index.html': page(alt('/zh-tw/', '/en/'), '<p>Home</p>', 'zh-Hant-TW'),
    });
    expect(englishPageProblems(dir)).toEqual([]);
  });

  it('flags wrong lang, CJK in body, a missing pair member and a one-way pair', () => {
    const dir = site({
      'en/a/index.html': page('', '<p>Hi</p>', 'zh-Hant-TW'),
      'en/b/index.html': page('', '<p>你好 world</p>'),
      'en/c/index.html': page('<link rel="alternate" hreflang="en" href="https://x.test/en/c/">', '<p>c</p>'),
      'en/d/index.html': page(alt('/zh-tw/d/', '/en/d/'), '<p>d</p>'),
      'zh-tw/d/index.html': page('', '<p>d</p>', 'zh-Hant-TW'),
    });
    const out = englishPageProblems(dir).join('\n');
    expect(out).toContain('en/a/index.html: <html lang> must be "en"');
    expect(out).toContain('en/b/index.html: visible text contains CJK');
    expect(out).toContain('en/c/index.html: hreflang "zh-Hant-TW" missing');
    expect(out).toContain('en/d/index.html: zh counterpart https://x.test/zh-tw/d/ does not point back');
  });

  it('flags CJK in the footer when it carries no lang attribute', () => {
    const dir = site({ 'en/a/index.html': '<html lang="en"><body><main><p>a</p></main><footer>NowGist 本站為民間整理</footer></body></html>' });
    expect(englishPageProblems(dir).join('\n')).toContain('en/a/index.html: visible text contains CJK');
  });

  it('requires alternates on every English page that has a zh counterpart, with correct self and zh entries', () => {
    const zhPage = page('', '<p>x</p>', 'zh-Hant-TW');
    const missing = site({ 'en/tools/severance/index.html': page('', '<p>x</p>'), 'zh-tw/tools/severance/index.html': zhPage });
    expect(englishPageProblems(missing).join('\n')).toContain('en/tools/severance/index.html: hreflang alternates missing');
    const wrongSelf = site({
      'en/tools/overtime/index.html': page(alt('/zh-tw/tools/overtime/', '/en/tools/severance/'), '<p>x</p>'),
      'zh-tw/tools/overtime/index.html': zhPage,
    });
    expect(englishPageProblems(wrongSelf).join('\n')).toContain('own hreflang "en" entry');
    const wrongZh = site({
      'en/tools/overtime/index.html': page(alt('/zh-tw/tools/', '/en/tools/overtime/'), '<p>x</p>'),
      'zh-tw/tools/index.html': zhPage,
    });
    expect(englishPageProblems(wrongZh).join('\n')).toContain('hreflang zh entry');
    const noZhPage = site({ 'en/tools/overtime/index.html': page(alt('/zh-tw/tools/overtime/', '/en/tools/overtime/'), '<p>x</p>') });
    expect(englishPageProblems(noZhPage).join('\n')).toContain('hreflang zh page does not exist');
    const ok = site({
      'en/tools/overtime/index.html': page(alt('/zh-tw/tools/overtime/', '/en/tools/overtime/'), '<p>x</p>'),
      'zh-tw/tools/overtime/index.html': page(alt('/zh-tw/tools/overtime/', '/en/tools/overtime/'), '<p>x</p>', 'zh-Hant-TW'),
    });
    expect(englishPageProblems(ok)).toEqual([]);
  });

  it('reports a missing en/ directory', () => {
    expect(englishPageProblems(site({ 'index.html': '' }))).toEqual(['en/ directory missing']);
  });
});

describe('sitemap and robots checks', () => {
  const xml = (locs: string[]) => `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((l) => `<url><loc>${l}</loc></url>`).join('')}</urlset>`;
  const ok = (extra: Record<string, string> = {}) => site({
    'index.html': '<html></html>',
    'zh-tw/subsidies/a/index.html': '<html></html>',
    '404.html': '<meta name="robots" content="noindex">',
    'robots.txt': 'User-agent: *\nSitemap: https://e.test/sitemap.xml\n',
    'sitemap.xml': xml(['https://e.test/', 'https://e.test/zh-tw/subsidies/a/']),
    ...extra,
  });

  it('passes for a consistent dist', () => {
    expect(sitemapProblems(ok(), ['a'], 'https://e.test')).toEqual([]);
  });
  it('lists sitemap locs', () => {
    expect(sitemapLocs(xml(['https://e.test/a&amp;b/']))).toEqual(['https://e.test/a&b/']);
  });
  it('flags missing files, home, subsidy, missing pages and noindex pages', () => {
    const dir = ok({
      'sitemap.xml': xml(['https://e.test/gone/', 'https://e.test/n/']),
      'n/index.html': '<meta name="robots" content="noindex">',
    });
    const p = sitemapProblems(dir, ['a'], 'https://e.test').join('\n');
    expect(p).toContain('home URL');
    expect(p).toContain('/zh-tw/subsidies/a/');
    expect(p).toContain('/gone/');
    expect(p).toContain('/n/');
  });
  it('flags absent sitemap, robots, 404 and a 404 without noindex or robots without Sitemap', () => {
    const dir = site({ 'index.html': '', '404.html': '<p>x</p>', 'robots.txt': 'User-agent: *\n' });
    const p = sitemapProblems(dir, [], 'https://e.test').join('\n');
    expect(p).toContain('sitemap.xml missing');
    expect(p).toContain('404.html must carry');
    expect(p).toContain('robots.txt must contain');
    expect(sitemapProblems(site({}), [], 'https://e.test').join('\n')).toContain('404.html missing');
  });
});

describe('toolsIndexProblems', () => {
  const page = (body: string) => site({ 'x/index.html': `<main>${body}</main>` });
  it('passes when every tool is linked and no group is empty', () => {
    const dir = page('<section><h2>G</h2><ul><li><a href="/a/">a</a></li><li><a href="/b/">b</a></li></ul></section>');
    expect(toolsIndexProblems(dir, 'x/index.html', ['/a/', '/b/'])).toEqual([]);
  });
  it('reports a missing link and an empty group heading', () => {
    const dir = page('<section><h2>G</h2><ul><li><a href="/a/">a</a></li></ul></section><section><h2>Empty</h2></section>');
    const p = toolsIndexProblems(dir, 'x/index.html', ['/a/', '/b/']);
    expect(p.some((x) => x.includes('no link to /b/'))).toBe(true);
    expect(p.some((x) => x.includes('empty group heading "Empty"'))).toBe(true);
  });
});

describe('homeToolCardProblems', () => {
  const home = (n: number, more: boolean) => site({ 'h/index.html': `<section id="toolbox"><ul>${'<li class="card">c</li>'.repeat(n)}</ul>${more ? '<p class="section-more"><a href="/t/">all</a></p>' : ''}</section>` });
  it('accepts up to the limit with the all-tools link', () => {
    expect(homeToolCardProblems(home(8, true), 'h/index.html', '/t/', 8)).toEqual([]);
  });
  it('rejects too many cards or a missing link', () => {
    expect(homeToolCardProblems(home(9, true), 'h/index.html', '/t/', 8)).toHaveLength(1);
    expect(homeToolCardProblems(home(3, false), 'h/index.html', '/t/', 8)).toHaveLength(1);
  });
});

describe('toolFormsAreInert and required home links', () => {
  it('requires disabled submit buttons on every tool page', () => {
    const dir = site({
      'a/index.html': '<form id="tool-form"><button type="submit" disabled>go</button></form>',
      'b/index.html': '<form id="tool-form"><button type="submit">go</button></form>',
    });
    expect(toolFormsAreInert(dir, ['a/index.html'])).toEqual([]);
    expect(toolFormsAreInert(dir, ['b/index.html'])).toHaveLength(1);
    expect(toolFormsAreInert(dir, ['c/index.html'])).toHaveLength(1);
  });
  it('requires given hrefs inside the home tool band', () => {
    const dir = site({ 'h/index.html': '<section id="toolbox"><ul><li class="card"><a href="/x/">x</a></li></ul><p class="section-more"><a href="/t/">all</a></p></section>' });
    expect(homeToolCardProblems(dir, 'h/index.html', '/t/', 8, ['/x/'])).toEqual([]);
    expect(homeToolCardProblems(dir, 'h/index.html', '/t/', 8, ['/y/'])).toHaveLength(1);
  });
});

describe('subsidyPageProblems', () => {
  const page = (title: string, h2s: string[], extra = '<meta name="description" content="摘要"><link rel="canonical" href="https://x/">') =>
    `<html><head><title>${title}</title>${extra}</head><body><main>${h2s.map((h) => `<h2>${h}</h2>`).join('')}</main></body></html>`;

  it('passes unique titles with the three sections in order', () => {
    const dir = site({
      'zh-tw/subsidies/a/index.html': page('甲｜誰能領、領多少、怎麼申請 | NowGist', ['誰能領', '領多少', '怎麼申請', '原文依據']),
      'zh-tw/subsidies/b/index.html': page('乙 | NowGist', ['誰能領', '領多少', '怎麼申請']),
    });
    expect(subsidyPageProblems(dir, ['a', 'b'])).toEqual([]);
  });

  it('reports duplicate titles, missing or misordered sections, and missing head tags', () => {
    const dir = site({
      'zh-tw/subsidies/a/index.html': page('甲 | NowGist', ['誰能領', '領多少', '怎麼申請']),
      'zh-tw/subsidies/b/index.html': page('甲 | NowGist', ['領多少', '誰能領', '怎麼申請']),
      'zh-tw/subsidies/c/index.html': page('丙', ['誰能領'], ''),
    });
    expect(subsidyPageProblems(dir, ['a', 'b', 'c', 'missing'])).toEqual([
      'zh-tw/subsidies/b/index.html: title "甲 | NowGist" duplicates zh-tw/subsidies/a/index.html',
      'zh-tw/subsidies/b/index.html: h2 sections must be 誰能領、領多少、怎麼申請 in order (found 領多少、誰能領、怎麼申請)',
      'zh-tw/subsidies/c/index.html: title "丙" must end with "| NowGist"',
      'zh-tw/subsidies/c/index.html: empty meta description',
      'zh-tw/subsidies/c/index.html: expected one canonical link',
      'zh-tw/subsidies/c/index.html: h2 sections must be 誰能領、領多少、怎麼申請 in order (found 誰能領)',
    ]);
  });
});
