import { formatMoney, type Locale } from './i18n/format';

export function el(tag: string, text?: string, cls?: string): HTMLElement {
  const n = document.createElement(tag);
  if (text !== undefined) n.textContent = text;
  if (cls) n.className = cls;
  return n;
}

export const fmtMoney = (n: number, locale: Locale = 'zh', maxFractionDigits?: number): string => formatMoney(n, locale, maxFractionDigits);

export function pageLocale(): Locale {
  return document.documentElement.lang.startsWith('zh') ? 'zh' : 'en';
}

export function numberField(form: HTMLFormElement, name: string): number | null {
  const v = new FormData(form).get(name);
  if (typeof v !== 'string' || v.trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function textField(form: HTMLFormElement, name: string): string {
  const v = new FormData(form).get(name);
  return typeof v === 'string' ? v : '';
}

export function todayTaipei(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date());
}

export function showResult(out: HTMLElement, nodes: HTMLElement[]): void {
  out.replaceChildren(...nodes);
}

/** Removes aria-invalid from every control under `root`. */
export function clearInvalid(root: ParentNode): void {
  root.querySelectorAll('[aria-invalid]').forEach((n) => n.removeAttribute('aria-invalid'));
}

/** Writes the localized message into the alert element, marks the offending controls and (by default) moves focus to the message. */
export function showError(err: HTMLElement, msg: string, bad: (Element | null)[] = [], focus = true): void {
  err.textContent = msg;
  err.hidden = false;
  for (const b of bad) b?.setAttribute('aria-invalid', 'true');
  if (focus) err.focus();
}

/**
 * Call after the tool's own submit listener. Clears old results when the page comes back from the
 * back/forward cache and, after an explicit submit, moves focus to the result heading (never away
 * from an error message).
 */
export function wireResults(form: HTMLFormElement, outs: HTMLElement[], focusHeading = true): void {
  window.addEventListener('pageshow', (ev) => {
    if (!ev.persisted) return;
    outs.forEach((o) => o.replaceChildren());
    form.parentElement?.querySelectorAll<HTMLElement>('[role="alert"]').forEach((e) => { e.hidden = true; });
    clearInvalid(form);
  });
  if (!focusHeading) return;
  form.addEventListener('submit', () => {
    if (document.activeElement?.getAttribute('role') === 'alert') return;
    const heading = outs.map((o) => o.querySelector('h2')).find((h) => h !== null);
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  });
}
