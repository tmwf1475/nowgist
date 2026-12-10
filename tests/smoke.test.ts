import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFormIsInert, planFormsAreInert, findBrokenLinks, missingExtraPages, missingNoindex, missingPages, splitByEmpty, unexpectedNoindex } from '../src/lib/smoke';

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
