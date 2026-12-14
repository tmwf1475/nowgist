// English text for the data files. A translation is a list of strings in the same order as the
// Chinese strings of its source file, plus a hash of those strings: when the Chinese changes, the
// hash no longer matches and the English page is not built (better missing than out of date).
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type ContentKind = 'guides' | 'subsidies' | 'plans';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Slot = [holder: any, key: string | number];

const NEEDS_TRANSLATION = /[\p{Script=Han}　-〿＀-￯]/u;

function slots(kind: ContentKind, o: any): Slot[] {
  const out: Slot[] = [];
  const add = (holder: any, ...keys: (string | number)[]) => {
    for (const k of keys) if (typeof holder?.[k] === 'string' && NEEDS_TRANSLATION.test(holder[k])) out.push([holder, k]);
  };
  const all = (list: any[] | undefined) => list?.forEach((_, i) => add(list, i));
  if (kind === 'guides') {
    add(o, 'title', 'description');
    all(o.summary);
    for (const s of o.sections) {
      add(s, 'heading');
      for (const b of s.blocks) {
        add(b, 'text');
        all(b.items);
        all(b.head);
        b.rows?.forEach(all);
      }
    }
    for (const f of o.faq ?? []) add(f, 'q', 'a');
    for (const s of o.sources) add(s, 'name');
  } else if (kind === 'subsidies') {
    add(o, 'name', 'agency', 'summary', 'amount', 'howToApply');
    all(o.eligibility.manualChecks);
  } else {
    add(o, 'name');
    for (const p of o.phases) add(p, 'label');
    for (const s of o.steps) add(s, 'title', 'summary');
    add(o.partnerNote, 'mother', 'father');
    all(o.notCovered);
  }
  return out;
}

export const sourceStrings = (kind: ContentKind, obj: unknown): string[] => slots(kind, obj).map(([h, k]) => h[k] as string);

export const sourceHash = (kind: ContentKind, obj: unknown): string =>
  createHash('sha256').update(JSON.stringify(sourceStrings(kind, obj))).digest('hex').slice(0, 16);

export interface Translation { source: string; text: string[] }

export const translationPath = (kind: ContentKind, id: string, dir: string = process.env.EN_DIR ?? 'data/en') =>
  join(dir, kind, `${id}.json`);

/** A translated copy of `obj`, or null when there is no translation or it is out of date. */
export function toEnglish<T>(kind: ContentKind, id: string, obj: T, dir?: string): T | null {
  const file = translationPath(kind, id, dir);
  if (!existsSync(file)) return null;
  const t = JSON.parse(readFileSync(file, 'utf8')) as Translation;
  const copy = structuredClone(obj);
  const places = slots(kind, copy);
  if (t.source !== sourceHash(kind, obj) || t.text.length !== places.length) return null;
  places.forEach(([holder, key], i) => { holder[key] = t.text[i]; });
  return copy;
}
