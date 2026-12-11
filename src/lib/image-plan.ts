export type ImageFormat = 'jpeg' | 'png' | 'webp';

const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

/** Returns null if any argument is non-finite or not positive. Never upscales. */
export function fitWithin(w: number, h: number, maxW: number, maxH: number): { w: number; h: number } | null {
  if (!pos(w, h, maxW, maxH)) return null;
  const scale = Math.min(1, maxW / w, maxH / h);
  if (scale >= 1) return { w, h };
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

/**
 * Centered crop of the given aspect (w/h). Returns null if any argument is
 * non-finite or not positive. Width and height are clamped to [1, source].
 */
export function cropRect(
  srcW: number,
  srcH: number,
  aspect: number,
): { x: number; y: number; w: number; h: number } | null {
  if (!pos(srcW, srcH, aspect)) return null;
  let w = srcW;
  let h = srcH;
  if (srcW / srcH > aspect) w = Math.round(srcH * aspect);
  else h = Math.round(srcW / aspect);
  w = Math.min(srcW, Math.max(1, w));
  h = Math.min(srcH, Math.max(1, h));
  return { x: Math.floor((srcW - w) / 2), y: Math.floor((srcH - h) / 2), w, h };
}

export function mimeFor(format: ImageFormat): string {
  return `image/${format}`;
}

export function extFor(format: ImageFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export function estimateSavings(oldBytes: number, newBytes: number): { savedBytes: number; percent: number } {
  const savedBytes = oldBytes - newBytes;
  const percent = oldBytes === 0 ? 0 : Math.round((savedBytes / oldBytes) * 1000) / 10;
  return { savedBytes, percent };
}
