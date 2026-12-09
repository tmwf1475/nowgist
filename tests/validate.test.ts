import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateDir } from '../src/lib/validate';
import { makeSubsidy } from './helpers';

function dirWith(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

describe('validateDir', () => {
  it('returns no failures for a missing directory', () => {
    expect(validateDir('/nonexistent/nowgist')).toEqual([]);
  });

  it('passes valid files', () => {
    const dir = dirWith({ 'sample-rent.json': JSON.stringify(makeSubsidy()) });
    expect(validateDir(dir)).toEqual([]);
  });

  it('reports invalid JSON', () => {
    const dir = dirWith({ 'broken.json': '{ not json' });
    const [f] = validateDir(dir);
    expect(f.file).toBe('broken.json');
    expect(f.errors[0]).toContain('invalid JSON');
  });

  it('reports schema errors with the field path', () => {
    const dir = dirWith({ 'sample-rent.json': JSON.stringify(makeSubsidy({ sourceUrl: 'not-a-url' })) });
    const [f] = validateDir(dir);
    expect(f.errors.join()).toContain('sourceUrl');
  });

  it('requires the id to match the filename', () => {
    const dir = dirWith({ 'other-name.json': JSON.stringify(makeSubsidy()) });
    const [f] = validateDir(dir);
    expect(f.errors[0]).toContain('must match filename');
  });

  it('ignores non-json files', () => {
    const dir = dirWith({ '.gitkeep': '' });
    expect(validateDir(dir)).toEqual([]);
  });
});
