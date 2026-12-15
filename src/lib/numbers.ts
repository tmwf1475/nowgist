// Compares the numbers in a Chinese text with those in its English counterpart.

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

const numbers = (s: string) => (s.match(/\d+(,\d{3})*(\.\d+)?/g) ?? []).map((n) => Number(n.replace(/,/g, '')));

/** Every way an English sentence may legitimately write a number found in the Chinese one. */
function written(en: string): Set<number> {
  const out = new Set(numbers(en));
  const lower = en.toLowerCase();
  MONTHS.forEach((m, i) => { if (new RegExp(`\\b${m}\\b`).test(lower)) out.add(i + 1); });
  WORDS.forEach((w, i) => { if (new RegExp(`\\b${w}\\b`).test(lower)) out.add(i + 1); });
  return out;
}

/**
 * Numbers in the Chinese that the English does not carry, allowing for how each language writes them:
 * 萬/億 and 3萬5千, ROC years, 割/折 as percentages, 22 時 as 10 p.m., "49 歲以下" as "under 50",
 * and a lone 1, which English says as "a", "each" or "yearly".
 */
export function lost(zh: string, en: string): string[] {
  const have = written(en);
  if (/\bmidnight\b/i.test(en)) have.add(24);
  const amount = (s: string) => Number(s.replace(/,/g, ''));
  const rest = zh
    .replace(/(\d)，(?=\d{3})/g, '$1,')
    .replace(/万/g, '萬')
    .replace(/(?<!\d)(\d{4})\.(\d{1,2})\.(\d{1,2})/g, '$1 $2 $3')
    .replace(/(?<!\d)(\d{3})\.(\d{1,2})\.(\d{1,2})/g, '民國$1 $2 $3')
    .replace(/(\d+)\s*萬\s*(\d+(?:,\d{3})*)\s*(千)?/g, (_, wan, tail, k) => ` ${amount(wan) * 10_000 + amount(tail) * (k ? 1000 : 1)} `)
    .replace(/(\d+)\s*([–~～至到-])\s*(\d+)\s*萬/g, '$1萬$2$3萬');
  return [...rest.matchAll(/(民國\s*)?(\d+(?:,\d{3})*(?:\.\d+)?)\s*(萬|億|千|割|成|折|時|點|歲以下)?/g)].flatMap(([whole, roc, digits, unit]) => {
    const n = amount(digits!);
    if (n === 1 && unit !== '萬' && unit !== '億') return [];
    const forms = [n];
    if (unit === '萬') forms.push(Math.round(n * 10_000));
    if (unit === '億') forms.push(Math.round(n * 100_000_000));
    if (roc || (n >= 80 && n <= 130 && !unit)) forms.push(n + 1911);
    if (unit === '割' || unit === '成') forms.push(n * 10);
    if (unit === '千') forms.push(n * 1000);
    if (unit === '折') forms.push(100 - n * 10, n * 10);
    if ((unit === '時' || unit === '點') && n > 12) forms.push(n - 12);
    if (unit === '歲以下') forms.push(n + 1);
    return forms.some((x) => have.has(x)) ? [] : [whole.trim()];
  });
}
