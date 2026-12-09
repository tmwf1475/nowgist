export type ProbeResult = 'ok' | 'redirect' | 'blocked' | 'error';

export function classifyProbe(status: number | null): ProbeResult {
  if (status === null) return 'error';
  if (status >= 200 && status < 300) return 'ok';
  if (status >= 300 && status < 400) return 'redirect';
  if (status === 403 || status === 429 || status === 451) return 'blocked';
  return 'error';
}
