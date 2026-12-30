import { addDays, daysBetween } from './dates';
import { isRealDate } from './date';

// Official rows and scope notes are stored in tool-evidence.json. Never infer
// payroll deductions by applying a flat rate to the gross wage.
export const labor2027 = [
  [30900, 804, 2812],
  [31800, 827, 2894],
  [33300, 866, 3030],
  [34800, 905, 3167],
  [36300, 944, 3303],
  [38200, 993, 3476],
  [40100, 1042, 3649],
  [42000, 1092, 3822],
  [43900, 1142, 3995],
  [45800, 1191, 4168],
] as const;

export function payslip(
  gross: number,
  insured: number,
  healthPerPerson: number,
  dependants: number,
  pensionBase: number,
  percent: number,
  other: number,
) {
  const row = insured
    ? labor2027.find((r) => r[0] === insured)
    : (labor2027.find((r) => gross <= r[0]) ?? labor2027[9]);
  if (!row || gross < 30900 || percent > 6 || (percent && !pensionBase)) return null;
  const health = healthPerPerson * (1 + Math.min(3, dependants));
  const pension = Math.round((pensionBase * percent) / 100);
  const net = gross - row[1] - health - pension - other;
  return net < 0 ? null : { band: row[0], worker: row[1], employer: row[2], health, pension, other, net };
}

export function refund(standard: number, reduced: number, fee: number) {
  // Combine tax-exclusive amounts across both rates before rounding.
  const baseUnits = standard * 10 * 27 + reduced * 25 * 11;
  const qualifies = baseUnits >= 5000 * 297;
  const tax = qualifies ? standard + reduced - baseUnits / 297 : 0;
  return { qualifies, base: baseUnits / 297, tax, net: Math.max(0, tax - fee) };
}

export function withdrawal(
  foreign: number,
  rate: number,
  localFee: number,
  bankFee: number,
  percent: number,
  count: number,
) {
  const principal = foreign * rate;
  const operator = localFee * rate * count;
  const bank = bankFee * count + (principal * percent) / 100;
  return { principal, operator, bank, total: principal + operator + bank };
}

// Weekday closures in the DGPA 116 office calendar. Weekends are added below.
export const closures = [
  '01-01',
  '02-04',
  '02-05',
  '02-08',
  '02-09',
  '02-10',
  '03-01',
  '04-05',
  '04-06',
  '04-30',
  '06-09',
  '09-15',
  '09-28',
  '10-11',
  '10-25',
  '12-24',
  '12-31',
];
export function leaveOptions(budget: number, from: string, through: string) {
  if (
    ![from, through].every((d) => isRealDate(d) && d.startsWith('2027-')) ||
    from > through ||
    !Number.isInteger(budget) ||
    budget < 0 ||
    budget > 30
  )
    return [];
  const options: { start: string; end: string; leave: string[]; days: number }[] = [];
  const calendar = Array.from({ length: daysBetween(from, through) + 1 }, (_, i) => {
    const date = addDays(from, i);
    const weekday = new Date(date + 'T00:00:00Z').getUTCDay();
    return { date, off: weekday === 0 || weekday === 6 || closures.includes(date.slice(5)) };
  });
  for (let i = 0; i < calendar.length; i++) {
    if (calendar[i - 1]?.off) continue;
    const leave: string[] = [];
    let j = i;
    for (; j < calendar.length; j++) {
      const day = calendar[j]!;
      if (!day.off && leave.length === budget) break;
      if (!day.off) leave.push(day.date);
    }
    if (j > i) options.push({ start: calendar[i]!.date, end: calendar[j - 1]!.date, days: j - i, leave });
  }
  return options
    .sort((a, b) => b.days - a.days || a.leave.length - b.leave.length || a.start.localeCompare(b.start))
    .slice(0, 5);
}

// 116 (2027) programme year, for applications filed from 2027-01-01.
export const regions = [
  // [income limit, limit for newlyweds or households with minor children, rent ceiling, levels 1/2/3].
  // Income must be strictly below the limit; rent may equal the ceiling.
  [62232, 72604, 55000, 8000, 5000, 3000],
  [53250, 62125, 45000, 5000, 4000, 2400],
  [53250, 62125, 45000, 3600, 3200, 2000],
  [51558, 60151, 45000, 5000, 4000, 2400],
  [46545, 54303, 45000, 5000, 4000, 2400],
  [49293, 57509, 45000, 5000, 4000, 2400],
  [49293, 57509, 45000, 3600, 3200, 2000],
  [46545, 54303, 40000, 4000, 3600, 2200],
  [46545, 54303, 40000, 3600, 3200, 2000],
  [50910, 59395, 40000, 4000, 3600, 2200],
  [50910, 59395, 40000, 3600, 3200, 2000],
  [45519, 53106, 39000, 3600, 3200, 2000],
  [46545, 54303, 39000, 3600, 3200, 2000],
] as const;

// newlywed: 0 no, 1 married by 2025-12-31, 2 married from 2026-01-01.
// newborn: a child born on or after 2026-01-01.
export function rentSupport(
  region: number,
  rent: number,
  income: number,
  members: number,
  age: number,
  low: string,
  social: boolean,
  young: boolean,
  newlywed: number,
  children: number,
  newborn: boolean,
) {
  const row = regions[region];
  if (!row || children >= members || (newborn && !children) || (young && (age >= 40 || newlywed))) return null;
  const incomeMax = newlywed || children ? row[1] : row[0];
  const rentMax = row[2];
  const tier =
    (low === 'low' && members >= 2) || (low === 'mid' && members >= 3)
      ? 1
      : members === 1 && age < 40 && low === 'none' && !social
        ? 3
        : 2;
  // Multipliers in tenths. Only the highest one applies.
  const childFactor = !children
    ? 10
    : !newborn
      ? 12 + children * 2
      : children <= 3
        ? 15 + children * 5
        : 30 + (children - 3) * 5;
  const factor = Math.max(
    young ? 12 : 10,
    newlywed === 2 ? 15 : newlywed ? 13 : 10,
    childFactor,
    low !== 'none' ? 14 : 10,
    social ? 12 : 10,
  );
  const ceiling = row[tier + 2]!;
  const amount = income >= incomeMax || rent > rentMax ? null : Math.min(rent, (ceiling * factor) / 10);
  return { incomeMax, rentMax, tier, ceiling, multiplier: factor / 10, amount };
}

// Confirmed eligibility only. A single live birth, with the order supplied
// separately for municipal and childcare rules. No projection of future months.
export function familyBudget(city: string, order: number, central: boolean, care: string, careOrder: number) {
  const local: Record<string, number> = {
    taipei: order === 1 ? 40000 : order === 2 ? 45000 : 50000,
    newtaipei: order === 1 ? 40000 : order === 2 ? 45000 : 50000,
    taoyuan: order === 1 ? 30000 : order === 2 ? 40000 : 50000,
    taichung: 20000 + Math.max(order - 2, 0) * 10000,
    tainan: order <= 2 ? 20000 : order <= 4 ? 30000 : 50000,
    kaohsiung: 30000,
  };
  const municipal = Object.hasOwn(local, city) ? local[city]! : 0;
  const national = central ? 100000 : 0;
  const monthly =
    care === 'home'
      ? careOrder === 1
        ? 5000
        : careOrder === 2
          ? 6000
          : 7000
      : care === 'public'
        ? 7000
        : care === 'partner'
          ? 13000
          : null;
  return { municipal, national, once: municipal + national, monthly };
}
