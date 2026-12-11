export type ImageFormat = 'jpeg' | 'png' | 'webp';

export function fitWithin(w: number, h: number, maxW: number, maxH: number): { w: number; h: number } {
  const scale = Math.min(1, maxW / w, maxH / h);
  if (scale >= 1) return { w, h };
  return { w: Math.max(1, Math.round(w * scale)), h: Math.max(1, Math.round(h * scale)) };
}

export function cropRect(srcW: number, srcH: number, aspect: number): { x: number; y: number; w: number; h: number } {
  let w = srcW;
  let h = srcH;
  if (srcW / srcH > aspect) w = Math.round(srcH * aspect);
  else h = Math.round(srcW / aspect);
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
