export type LoanInput = { principal: number; annualRatePct: number; years: number };
export type LoanRow = { n: number; interest: number; principal: number; balance: number };
export type LoanResult =
  | { monthly: number; totalPaid: number; totalInterest: number; schedule: LoanRow[] }
  | { error: string };

const MAX_MONTHS = 1200;

export function amortize({ principal, annualRatePct, years }: LoanInput): LoanResult {
  if (![principal, annualRatePct, years].every(Number.isFinite)) return { error: 'not finite' };
  if (principal <= 0) return { error: 'principal must be positive' };
  if (annualRatePct < 0) return { error: 'rate must not be negative' };
  if (years <= 0) return { error: 'years must be positive' };
  const n = years * 12;
  if (!Number.isInteger(n)) return { error: 'term must be a whole number of months' };
  if (n > MAX_MONTHS) return { error: 'term too long' };

  // expm1/log1p keep precision at tiny rates, where 1 - (1+r)^-n cancels.
  const r = annualRatePct / 100 / 12;
  const monthly = r === 0 ? principal / n : (principal * r) / -Math.expm1(-n * Math.log1p(r));
  if (!Number.isFinite(monthly)) return { error: 'not finite' };

  const schedule: LoanRow[] = [];
  let balance = principal;
  for (let i = 1; i <= n; i++) {
    const interest = balance * r;
    const paid = monthly - interest;
    balance -= paid;
    schedule.push({ n: i, interest, principal: paid, balance });
  }
  const totalPaid = monthly * n;
  return { monthly, totalPaid, totalInterest: totalPaid - principal, schedule };
}
