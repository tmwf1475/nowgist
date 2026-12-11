import { describe, expect, it } from 'vitest';
import { evaluate } from '../src/lib/calc';

const val = (s: string) => {
  const r = evaluate(s);
  if (!r.ok) throw new Error(r.error);
  return r.value;
};

describe('calc evaluate', () => {
  it('precedence', () => expect(val('2+3*4')).toBe(14));
  it('parentheses', () => expect(val('(2+3)*4')).toBe(20));
  it('unary minus', () => {
    expect(val('-5+2')).toBe(-3);
    expect(val('3*-2')).toBe(-6);
    expect(val('--2')).toBe(2);
  });
  it('percent postfix', () => {
    expect(val('10%')).toBe(0.1);
    expect(val('50%')).toBe(0.5);
    expect(val('200*10%')).toBe(20);
  });
  it('hides float noise', () => expect(val('0.1+0.2')).toBe(0.3));
  it('normalises ×÷ and commas and whitespace', () => {
    expect(val(' 6 × 7 ')).toBe(42);
    expect(val('8÷2')).toBe(4);
    expect(val('1，000+1')).toBe(1001);
  });
  it('accepts fullwidth input via NFKC', () => {
    expect(val('２＋３')).toBe(5);
    expect(val('（１＋２）×３')).toBe(9);
  });
  it('commas only as thousands separators', () => {
    expect(val('1,000+1')).toBe(1001);
    expect(val('1,234,567')).toBe(1234567);
    for (const s of ['1,2', '2, 3', '1,0000', '1234,567', ',5', '5,']) {
      expect(evaluate(s).ok, s).toBe(false);
    }
  });
  it('errors', () => {
    for (const s of ['1/0', '(1+', 'abc', '', '   ', '1+', '2 3', '1)', '.', '0/0']) {
      expect(evaluate(s).ok, s).toBe(false);
    }
  });
  it('deep nesting yields error not stack overflow', () => {
    const s = '('.repeat(200) + '1' + ')'.repeat(200);
    expect(evaluate(s).ok).toBe(false);
    expect(val('('.repeat(20) + '1' + ')'.repeat(20))).toBe(1);
  });
  it('non-finite result is an error', () => {
    expect(evaluate('9'.repeat(200) + '*' + '9'.repeat(200)).ok).toBe(false);
  });
});
