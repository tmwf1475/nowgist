function expand(hex: string): [number, number, number] {
  let h = hex.trim().replace('#', '');
  if (h.length === 3) h = [...h].map((c) => c + c).join('');
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`bad colour: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
function luminance(hex: string): number {
  const [r, g, b] = expand(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrastRatio(fg: string, bg: string): number {
  const [a, b] = [luminance(fg), luminance(bg)].sort((x, y) => y - x) as [number, number];
  return (a + 0.05) / (b + 0.05);
}
export function parseTokenPairs(css: string): { name: string; fg: string; bg: string; min: number }[] {
  const vars = new Map<string, string>();
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\s*;/g)) vars.set(m[1]!, m[2]!);
  const out: { name: string; fg: string; bg: string; min: number }[] = [];
  for (const m of css.matchAll(/\/\*\s*pair:\s*(\S+)\s+(--[\w-]+)\s+(--[\w-]+)\s+([\d.]+)\s*\*\//g)) {
    const fg = vars.get(m[2]!);
    const bg = vars.get(m[3]!);
    if (!fg || !bg) throw new Error(`pair ${m[1]} uses an undeclared variable`);
    out.push({ name: m[1]!, fg, bg, min: Number(m[4]) });
  }
  return out;
}
