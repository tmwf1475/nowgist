import { describe, expect, it } from 'vitest';
import { guidesFor } from '../src/lib/localized';
import { HOME_AD_ENABLED, homeContent, homeSlugs, type Src } from '../src/lib/home-content';

const DATE = /^\d{4}-\d{2}-\d{2}$/;

describe('homepage content', () => {
  for (const locale of ['zh', 'en'] as const) {
    const c = homeContent(locale);
    const slugs = homeSlugs(c);
    const known = new Set(guidesFor(locale).map((g) => g.slug));
    describe(locale, () => {
      it('links only to guides that exist in this language', () => {
        expect(slugs.filter((x) => !known.has(x))).toEqual([]);
      });
      it('links to each guide at most once', () => {
        const dup = slugs.filter((x, i) => slugs.indexOf(x) !== i);
        expect(dup).toEqual([]);
      });
      it('uses https source links and valid dates', () => {
        const srcs: Src[] = [...c.slides.flatMap((x) => x.sources), ...c.numbers.map((x) => x.source), ...c.go.map((x) => x.source), ...c.countdown.map((x) => x.source)];
        for (const x of srcs) {
          expect(x.url.startsWith('https://')).toBe(true);
          expect(x.name.length).toBeGreaterThan(0);
        }
        for (const d of [...c.slides.map((x) => x.expires), ...c.countdown.map((x) => x.date)]) expect(d).toMatch(DATE);
      });
      it('has the agreed block sizes', () => {
        expect(c.slides.length).toBe(locale === 'zh' ? 5 : 4);
        expect(c.numbers.length).toBe(4);
        expect(c.go.length).toBe(4);
        expect(c.categories.length).toBe(4);
      });
      it('never shows check-date or verification wording', () => {
        const all = JSON.stringify(c);
        for (const w of ['已查核', '待查證', '查核', 'verified on', 'Checked on']) expect(all).not.toContain(w);
      });
    });
  }
  it('keeps the ad slot hidden until AdSense passes', () => expect(HOME_AD_ENABLED).toBe(false));
});
