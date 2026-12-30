import { expect, it } from 'vitest';
import {
  familyBudget,
  labor2027,
  leaveOptions,
  payslip,
  refund,
  rentSupport,
  withdrawal,
} from '../src/lib/estimates';
import { notes } from '../src/lib/reader-notes';
import { existsSync } from 'node:fs';
it('uses full month employee rows without subtracting employer contributions', () => {
  for (const [band, worker, employer] of labor2027)
    expect(payslip(band, 0, 500, 5, 0, 0, 0)).toMatchObject({ band, worker, employer, net: band - worker - 2000 });
  expect(payslip(31801, 0, 0, 0, 33300, 6, 0)).toMatchObject({ worker: 866, pension: 1998 });
  expect(payslip(80000, 0, 0, 0, 0, 0, 0)?.worker).toBe(1191);
  expect(payslip(30900, 0, 0, 0, 0, 6, 0)).toBeNull();
});
it('combines tax bases before testing the per-store threshold', () => {
  expect(refund(3300, 2160, 40)).toMatchObject({ net: 420, qualifies: true });
  expect(refund(3299, 2160, 0).qualifies).toBe(false);
  expect(refund(5500, 0, 501).net).toBe(0);
});
it('charges both fixed fees per use', () => expect(withdrawal(5000, 2, 10, 100, 1.5, 2).total).toBe(10390));
it('finds the lunar new year bridge and rejects reversed dates', () => {
  expect(leaveOptions(2, '2027-02-01', '2027-02-28')[0]).toMatchObject({
    days: 11,
    leave: ['2027-02-11', '2027-02-12'],
  });
  expect(leaveOptions(0, '2027-01-01', '2027-01-03')[0]?.days).toBe(3);
  expect(leaveOptions(1, '2027-01-03', '2027-01-01')).toEqual([]);
});
it('treats rent cap as inclusive and income limit as exclusive; uses highest supplement', () => {
  const check = (rent: number, income: number) =>
    rentSupport(0, rent, income, 3, 38, 'mid', true, false, 1, 2, false);
  expect(check(55000, 72603)).toMatchObject({ amount: 12800, tier: 1 });
  expect(check(55001, 0)?.amount).toBeNull();
  expect(check(5000, 72604)?.amount).toBeNull();
  expect(check(5000, 0)?.amount).toBe(5000);
});
it('applies the 2027 income limits and marriage or newborn multipliers', () => {
  const run = (members: number, newlywed: number, children: number, newborn: boolean, income = 0) =>
    rentSupport(0, 50000, income, members, 38, 'none', false, false, newlywed, children, newborn);
  expect(run(1, 0, 0, false, 62231)?.amount).toBe(3000);
  expect(run(1, 0, 0, false, 62232)?.amount).toBeNull();
  expect(run(2, 1, 0, false, 72603)).toMatchObject({ incomeMax: 72604, multiplier: 1.3 });
  expect(run(2, 2, 0, false)?.multiplier).toBe(1.5);
  expect([1, 2, 3, 4].map((n) => run(6, 0, n, false)?.multiplier)).toEqual([1.4, 1.6, 1.8, 2]);
  expect([1, 2, 3, 4].map((n) => run(6, 0, n, true)?.multiplier)).toEqual([2, 2.5, 3, 3.5]);
  expect(run(2, 0, 0, true)).toBeNull();
});
it('keeps recurring grants separate', () => {
  expect(familyBudget('taipei', 2, true, 'home', 3)).toMatchObject({ once: 145000, monthly: 7000 });
  expect(familyBudget('tainan', 5, false, 'partner', 1)).toMatchObject({ once: 50000, monthly: 13000 });
});
it('attaches bilingual examples to published records', () => {
  expect(Object.keys(notes)).toHaveLength(41);
  for (const [id, entries] of Object.entries(notes)) {
    expect(['guides', 'subsidies'].some((k) => existsSync(`data/${k}/${id}.json`))).toBe(true);
    for (const [zh, en] of entries) {
      expect(zh.length).toBeGreaterThan(20);
      expect(en).not.toMatch(/\p{Script=Han}/u);
    }
  }
});
