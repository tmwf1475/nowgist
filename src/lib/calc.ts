export type CalcResult = { ok: true; value: number } | { ok: false; error: string };

const MAX_DEPTH = 100;

class CalcError extends Error {}

export function evaluate(expr: string): CalcResult {
  // NFKC folds fullwidth digits/operators/parens/comma to ASCII.
  const text = expr.normalize('NFKC');
  if (/[\d.]\s+[\d.]/.test(text)) return { ok: false, error: 'unexpected input' };
  // A comma is accepted only as a thousands separator (1,000 / 1,234,567).
  const src = text
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+(?!\d)/g, (m) => m.replace(/,/g, ''))
    .replace(/\s+/g, '');
  if (src.includes(',')) return { ok: false, error: 'unexpected input' };
  if (src === '') return { ok: false, error: 'empty' };
  let pos = 0;
  let depth = 0;

  const fail = (msg: string): never => {
    throw new CalcError(msg);
  };

  function parseExpr(): number {
    let v = parseTerm();
    while (src[pos] === '+' || src[pos] === '-') {
      const op = src[pos++];
      const r = parseTerm();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  function parseTerm(): number {
    let v = parseUnary();
    while (src[pos] === '*' || src[pos] === '/') {
      const op = src[pos++];
      const r = parseUnary();
      if (op === '/') {
        if (r === 0) fail('division by zero');
        v = v / r;
      } else v = v * r;
    }
    return v;
  }

  function parseUnary(): number {
    if (src[pos] === '-') {
      pos++;
      if (++depth > MAX_DEPTH) fail('too deep');
      const v = -parseUnary();
      depth--;
      return v;
    }
    if (src[pos] === '+') {
      pos++;
      if (++depth > MAX_DEPTH) fail('too deep');
      const v = parseUnary();
      depth--;
      return v;
    }
    let v = parsePrimary();
    while (src[pos] === '%') {
      pos++;
      v = v / 100;
    }
    return v;
  }

  function parsePrimary(): number {
    if (src[pos] === '(') {
      pos++;
      if (++depth > MAX_DEPTH) fail('too deep');
      const v = parseExpr();
      if (src[pos] !== ')') fail('missing )');
      pos++;
      depth--;
      return v;
    }
    const m = /^(?:\d+\.?\d*|\.\d+)/.exec(src.slice(pos));
    if (!m) return fail('unexpected input');
    pos += m[0].length;
    return Number(m[0]);
  }

  try {
    const v = parseExpr();
    if (pos < src.length) fail('unexpected input');
    if (!Number.isFinite(v)) fail('not finite');
    return { ok: true, value: Number(v.toPrecision(12)) };
  } catch (e) {
    if (e instanceof CalcError) return { ok: false, error: e.message };
    throw e;
  }
}
