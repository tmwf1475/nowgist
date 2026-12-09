import { createHash } from 'node:crypto';
import * as cheerio from 'cheerio';

export interface Snapshot {
  id: string;
  url: string;
  hash: string;
  fetchedAt: string;
}

export type ChangeKind = 'new' | 'changed' | 'unchanged';

export function extractText(html: string, selector?: string): string {
  const $ = cheerio.load(html);
  $('script, style, noscript, nav, header, footer').remove();
  const scope = selector ? $(selector) : $('body');
  return scope.text().replace(/\s+/g, ' ').trim();
}

export function hashText(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

export function diffSnapshots(
  prev: Record<string, Snapshot>,
  next: Snapshot[],
): { id: string; kind: ChangeKind }[] {
  return next.map((n) => {
    const old = prev[n.id];
    const kind: ChangeKind = !old ? 'new' : old.hash === n.hash ? 'unchanged' : 'changed';
    return { id: n.id, kind };
  });
}

export type FailureState = Record<string, { count: number; lastError: string; since: string }>;

export function recordFailure(state: FailureState, id: string, error: string, date: string): FailureState {
  const prev = state[id];
  return {
    ...state,
    [id]: { count: (prev?.count ?? 0) + 1, lastError: error, since: prev?.since ?? date },
  };
}

export function recordSuccess(state: FailureState, id: string): FailureState {
  const { [id]: _removed, ...rest } = state;
  return rest;
}

export function idsNeedingAlert(state: FailureState, threshold = 3): string[] {
  return Object.entries(state).filter(([, v]) => v.count >= threshold).map(([id]) => id);
}

export function pruneToSources<T>(state: Record<string, T>, sourceIds: string[]): Record<string, T> {
  const keep = new Set(sourceIds);
  return Object.fromEntries(Object.entries(state).filter(([id]) => keep.has(id)));
}
