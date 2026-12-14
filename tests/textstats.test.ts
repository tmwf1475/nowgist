import { describe, expect, it } from 'vitest';
import { textStats } from '../src/lib/textstats';

describe('textStats', () => {
  it('empty string is all zeros', () => {
    expect(textStats('')).toEqual({ characters: 0, charactersNoSpace: 0, cjk: 0, words: 0, lines: 0, paragraphs: 0 });
  });
  it('mixed 你好 world 123', () => {
    expect(textStats('你好 world 123')).toEqual({
      characters: 12,
      charactersNoSpace: 10,
      cjk: 2,
      words: 2,
      lines: 1,
      paragraphs: 1,
    });
  });
  it('emoji is one code point', () => {
    expect(textStats('😀').characters).toBe(1);
    expect(textStats('a😀b').characters).toBe(3);
  });
  it("contractions and hyphens form one word", () => {
    expect(textStats("don't well-known").words).toBe(2);
  });
  it('lines and paragraphs', () => {
    const s = 'a\nb\n\n\nc\r\nd';
    const r = textStats(s);
    expect(r.lines).toBe(6);
    expect(r.paragraphs).toBe(2);
  });
  it('whitespace-only text has no paragraphs', () => {
    expect(textStats('  \n \n').paragraphs).toBe(0);
  });
});
