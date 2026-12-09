import { describe, expect, it } from 'vitest';
import { classifyProbe } from '../src/lib/probe';

describe('classifyProbe', () => {
  it('treats 2xx as ok', () => {
    expect(classifyProbe(200)).toBe('ok');
    expect(classifyProbe(204)).toBe('ok');
  });
  it('treats 3xx as redirect', () => {
    expect(classifyProbe(301)).toBe('redirect');
    expect(classifyProbe(302)).toBe('redirect');
  });
  it('treats 403, 429 and 451 as blocked', () => {
    expect(classifyProbe(403)).toBe('blocked');
    expect(classifyProbe(429)).toBe('blocked');
    expect(classifyProbe(451)).toBe('blocked');
  });
  it('treats other 4xx/5xx and network failure as error', () => {
    expect(classifyProbe(404)).toBe('error');
    expect(classifyProbe(500)).toBe('error');
    expect(classifyProbe(null)).toBe('error');
  });
});
