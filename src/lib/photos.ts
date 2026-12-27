// Photographs on guide pages. Each file in data/photos/<guide slug>.json lists the pictures of that guide;
// the image itself lives in public/img/attractions. Only openly licensed pictures are allowed, and every one
// carries its creator, licence and source so the page can credit it.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';

export const ALLOWED_LICENSES = ['CC0', 'Public domain', 'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0', 'CC BY-SA 2.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0', 'Attribution'] as const;

const photo = z
  .object({
    file: z.string().regex(/^\/img\/attractions\/[a-z0-9-]+\.jpg$/),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    alt: z.object({ zh: z.string().min(4), en: z.string().min(4) }).strict(),
    creator: z.string().min(2),
    license: z.enum(ALLOWED_LICENSES),
    licenseUrl: z.string().url(),
    sourceUrl: z.string().url(),
  })
  .strict();
export type Photo = z.infer<typeof photo>;

const dir = () => process.env.PHOTOS_DIR ?? 'data/photos';

export function loadPhotos(slug: string): Photo[] {
  const path = join(dir(), `${slug}.json`);
  if (!existsSync(path)) return [];
  return z.array(photo).parse(JSON.parse(readFileSync(path, 'utf8')));
}

export function loadAllPhotos(): Record<string, Photo[]> {
  if (!existsSync(dir())) return {};
  return Object.fromEntries(readdirSync(dir()).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), loadPhotos(f.slice(0, -5))]));
}
