import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadPlans, subsidyIdsIn, validatePlansDir } from '../src/lib/plans';
import { makePlan } from './helpers';

function dirWith(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'nowgist-plans-'));
  for (const [name, content] of Object.entries(files)) writeFileSync(join(dir, name), content);
  return dir;
}

describe('subsidyIdsIn', () => {
  it('lists json basenames and tolerates a missing dir', () => {
    expect(subsidyIdsIn('/nonexistent/nowgist')).toEqual([]);
    expect(subsidyIdsIn('tests/fixtures/site').sort()).toEqual(['sample-rent', 'sample-senior']);
  });
});

describe('validatePlansDir', () => {
  it('returns no failures for a missing directory', () => {
    expect(validatePlansDir('/nonexistent/nowgist', [])).toEqual([]);
  });

  it('passes the fixture plan when its subsidy exists', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    expect(validatePlansDir(dir, ['sample-rent'])).toEqual([]);
  });

  it('reports invalid JSON', () => {
    const [f] = validatePlansDir(dirWith({ 'broken.json': '{ nope' }), []);
    expect(f.file).toBe('broken.json');
    expect(f.errors[0]).toContain('invalid JSON');
  });

  it('reports schema errors with their path', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan({ steps: [] })) });
    const [f] = validatePlansDir(dir, ['sample-rent']);
    expect(f.errors.join('\n')).toContain('steps');
  });

  it('reports an id that does not match the filename', () => {
    const dir = dirWith({ 'other.json': JSON.stringify(makePlan()) });
    const [f] = validatePlansDir(dir, ['sample-rent']);
    expect(f.errors.join('\n')).toContain('must match filename');
  });

  it('reports a subsidyId that has no subsidy file', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    const [f] = validatePlansDir(dir, []);
    expect(f.errors.join('\n')).toContain('maternity-grant');
    expect(f.errors.join('\n')).toContain('sample-rent');
  });
});

describe('loadPlans', () => {
  it('returns [] for a missing directory', () => {
    expect(loadPlans('/nonexistent/nowgist', 'tests/fixtures/site')).toEqual([]);
  });

  it('loads the fixture plan', () => {
    const plans = loadPlans('tests/fixtures/plans', 'tests/fixtures/site');
    expect(plans.map((p) => p.id)).toEqual(['sample-birth']);
    expect(plans[0].steps).toHaveLength(5);
  });

  it('throws listing the failures when a plan is invalid', () => {
    const dir = dirWith({ 'sample-birth.json': JSON.stringify(makePlan()) });
    expect(() => loadPlans(dir, '/nonexistent/nowgist')).toThrow(/sample-birth\.json/);
  });
});
