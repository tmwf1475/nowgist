/** lang attribute for an official quote, which is kept in its source language on every page. */
export function quoteLang(quote: string): 'ja' | 'ko' | 'zh-Hant-TW' | undefined {
  if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(quote)) return 'ja';
  if (/\p{Script=Hangul}/u.test(quote)) return 'ko';
  if (/\p{Script=Han}/u.test(quote)) return 'zh-Hant-TW';
  return undefined;
}
