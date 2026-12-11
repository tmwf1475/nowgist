export type TextStats = {
  characters: number;
  charactersNoSpace: number;
  cjk: number;
  words: number;
  lines: number;
  paragraphs: number;
};

const WORD = /[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g;

/**
 * Characters are Unicode code points, so ZWJ emoji sequences and combining
 * marks count as several characters. A trailing newline counts a final empty line.
 */
export function textStats(s: string): TextStats {
  if (s === '') return { characters: 0, charactersNoSpace: 0, cjk: 0, words: 0, lines: 0, paragraphs: 0 };
  const chars = [...s];
  const noSpace = [...s.replace(/\s/gu, '')];
  const cjk = s.match(/\p{Script=Han}/gu)?.length ?? 0;
  const words = s.match(WORD)?.length ?? 0;
  const norm = s.replace(/\r\n|\r/g, '\n');
  const lines = norm.split('\n').length;
  const paragraphs = norm.split(/\n[ \t]*\n/).filter((p) => p.trim() !== '').length;
  return { characters: chars.length, charactersNoSpace: noSpace.length, cjk, words, lines, paragraphs };
}
