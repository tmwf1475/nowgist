// A single name (e.g. a shopping centre) can occur in unrelated cities.
// Allow a lone match only for these paired morning/afternoon tours.
export function pairPriority(a: string, b: string, common: number) {
  if (!common) return 0;
  const paired = ['kinmen-e-wind-lion-god-', 'matsu-121-nangan-', 'matsu-122-nangan-'];
  const has = (s: string, prefix: string) => s.startsWith(`taiwan-tourist-shuttle-${prefix}`);
  if (has(a, paired[0]!) && has(b, paired[0]!)) return Infinity;
  if (paired.slice(1).some(p => has(a,p)) && paired.slice(1).some(p => has(b,p))) return Infinity;
  return common >= 2 ? common : 0;
}
