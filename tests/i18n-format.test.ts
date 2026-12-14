import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { fmt, formatMoney, htmlLang, jsonForScript, plural } from '../src/lib/i18n';
import * as format from '../src/lib/i18n/format';

describe('dictionary-free i18n helpers', () => {
  it('imports no dictionary or registry (type-only imports excepted)', () => {
    const src = readFileSync('src/lib/i18n/format.ts', 'utf8');
    const specs = [...src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)].map((m) => m[1]!);
    for (const s of specs) expect(s).not.toMatch(/(^|\/)(zh|en|tools|index)(\.ts)?$|i18n$/);
    expect(src).not.toMatch(/\.\/(zh|en)['"]|tools['"]/);
  });
  it('index re-exports the same helpers', () => {
    expect(fmt).toBe(format.fmt);
    expect(plural).toBe(format.plural);
    expect(formatMoney).toBe(format.formatMoney);
    expect(jsonForScript).toBe(format.jsonForScript);
    expect(htmlLang).toBe(format.htmlLang);
  });
  it('client scripts of tool components import the format module, not the index', () => {
    for (const f of ['src/lib/tool-dom.ts']) expect(readFileSync(f, 'utf8')).not.toMatch(/from '\.\/i18n'/);
  });
});
