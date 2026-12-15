import { quoteLang } from './quote-lang';
import { el } from './tool-dom';

/** Browser twin of Quote.astro: a blockquote for an official quote. */
export function quoteBlock(text: string, locale: string, english: Record<string, string>): HTMLElement {
  const lang = quoteLang(text);
  const block = el('blockquote');
  if (locale !== 'en' || !lang) {
    block.textContent = text;
    if (lang) block.lang = lang;
    return block;
  }
  if (english[text]) block.append(el('span', english[text]));
  const details = el('details', undefined, 'original');
  const original = el('span', text);
  original.lang = lang;
  details.append(el('summary', 'Original official text'), original);
  block.append(details);
  return block;
}
