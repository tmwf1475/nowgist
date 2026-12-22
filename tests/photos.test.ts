import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadAllPhotos, loadPhotos, ALLOWED_LICENSES } from '../src/lib/photos';
import { loadGuides } from '../src/lib/guides';

describe('photos', () => {
  const all = loadAllPhotos();
  const slugs = new Set(loadGuides().map((g) => g.slug));

  it('each photo file belongs to a guide', () => {
    for (const slug of Object.keys(all)) expect(slugs.has(slug), slug).toBe(true);
  });

  it('every photo has its file, credit, licence and both alt texts', () => {
    for (const [slug, list] of Object.entries(all)) {
      for (const p of list) {
        expect(existsSync(join('public', p.file)), `${slug} ${p.file}`).toBe(true);
        expect(ALLOWED_LICENSES, `${slug} licence ${p.license}`).toContain(p.license);
        expect(p.creator.length).toBeGreaterThan(1);
        expect(p.licenseUrl.startsWith('https://')).toBe(true);
        expect(p.sourceUrl.startsWith('https://commons.wikimedia.org/')).toBe(true);
        expect(p.alt.zh.length).toBeGreaterThan(3);
        expect(p.alt.en.length).toBeGreaterThan(3);
      }
    }
  });

  it('no image file lies unused', () => {
    const used = new Set(Object.values(all).flat().map((p) => p.file));
    const dir = 'public/img/attractions';
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir)) expect(used.has(`/img/attractions/${f}`), f).toBe(true);
  });

  it('loadPhotos returns an empty list for a guide without photos', () => {
    expect(loadPhotos('no-such-guide')).toEqual([]);
  });
});
