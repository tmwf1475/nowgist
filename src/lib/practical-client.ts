import { payslip, labor2027, leaveOptions, withdrawal, refund, familyBudget, rentSupport } from './estimates';
import { addDays } from './dates';
const form = document.querySelector<HTMLFormElement>('form[data-tool]')!;
const answer = document.querySelector<HTMLElement>('#answer')!;
const trips = document.querySelectorAll<HTMLAnchorElement>('[data-trip]');
const en = document.documentElement.lang === 'en';
const t = (a: string, b: string) => (en ? b : a);
const money = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 });
const invalid = t('請核對金額、日期順序與身分條件。', 'Check amounts, date order and household details.');
function result() {
  const values = Array.from(
    form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input,select'),
    (f) => f.value,
  );
  const n = (i: number) => Number(values[i]);
  switch (form.dataset.tool) {
    case 'paycheck': {
      const p = payslip(n(0), labor2027[n(1) - 1]?.[0] ?? 0, n(2), n(3), n(4), n(5), n(6));
      if (!p) return invalid;
      return t(
        `預估實領 NT$${money(p.net)}\n投保級距 ${p.band}，勞就保自付 ${p.worker}，健保 ${p.health}，自提 ${p.pension}，其他 ${p.other}。\n雇主另付勞就保 ${p.employer}，不從薪資扣除。`,
        `Estimated net NT$${money(p.net)}\nInsured pay ${p.band}, labor & employment ${p.worker}, NHI ${p.health}, pension ${p.pension}, other ${p.other}.\nEmployer insurance share ${p.employer} is separate.`,
      );
    }
    case 'japan-refund': {
      const r = refund(n(0), n(1), n(2));
      return (
        t(`未稅約 ¥${money(r.base)}。`, `Pre-tax approx. ¥${money(r.base)}. `) +
        (r.qualifies
          ? t(
              `稅額約 ¥${money(r.tax)}，扣費後預估退 ¥${money(r.net)}。`,
              `Tax approx. ¥${money(r.tax)}, net refund ¥${money(r.net)}.`,
            )
          : t('未達門檻。', 'Below threshold.'))
      );
    }
    case 'atm-fees': {
      const [a, b] = [1, 6].map((i) => withdrawal(n(0), n(i), n(i + 1), n(i + 2), n(i + 3), n(i + 4))) as [
        ReturnType<typeof withdrawal>,
        ReturnType<typeof withdrawal>,
      ];
      return (
        [a, b]
          .map(
            (x, i) =>
              `${i ? 'B' : 'A'} · NT$${money(x.total)} ` +
              t(
                `（本金 ${money(x.principal)}、機台 ${money(x.operator)}、銀行 ${money(x.bank)}）`,
                `(cash ${money(x.principal)}, ATM ${money(x.operator)}, bank ${money(x.bank)})`,
              ),
          )
          .join('\n') + `\n${t('差額', 'Difference')} NT$${money(Math.abs(a.total - b.total))}`
      );
    }
    case 'leave-planner':
      return (
        leaveOptions(n(0), values[1]!, values[2]!)
          .map(
            (x) =>
              `${x.start} – ${x.end} · ${x.days}${t(' 天，請假：', ' days, take: ')}${x.leave.join(', ') || t('不用請假', 'none')}`,
          )
          .join('\n') || t('請確認日期或增加可請天數。', 'Check dates or increase leave.')
      );
    case 'family-budget': {
      const f = familyBudget(
        ['', 'taipei', 'newtaipei', 'taoyuan', 'taichung', 'tainan', 'kaohsiung'][n(0)]!,
        n(1),
        !!n(2),
        ['', 'home', 'public', 'partner'][n(3)]!,
        n(4),
      );
      return (
        t(
          `一次合計 NT$${money(f.once)}（地方 ${f.municipal}、中央 ${f.national}）\n每月另計：`,
          `One-off NT$${money(f.once)} (city ${f.municipal}, national ${f.national})\nMonthly: `,
        ) +
        (f.monthly ? (n(3) > 1 ? t('起額 ', 'from ') : '') + `NT$${money(f.monthly)}` : t('未列入', 'excluded'))
      );
    }
    case 'rent-support': {
      const r = rentSupport(
        n(0),
        n(1),
        n(2),
        n(3),
        n(4),
        ['none', 'low', 'mid'][n(5)]!,
        !!n(6),
        !!n(7),
        n(8),
        n(9),
        !!n(10),
      );
      if (!r) return invalid;
      return (
        t(
          `所得須低於 ${r.incomeMax}，月租不得超過 ${r.rentMax}。\n`,
          `Income below ${r.incomeMax}, rent at most ${r.rentMax}.\n`,
        ) +
        (r.amount === null
          ? t('未通過所得或租金檢查。', 'Income or rent outside limits.')
          : t(
              `第 ${r.tier} 級，${r.ceiling} × ${r.multiplier}，以租金為限。每月估計 NT$${money(r.amount)}。`,
              `Tier ${r.tier}: ${r.ceiling} × ${r.multiplier}, capped at rent. Monthly estimate NT$${money(r.amount)}.`,
            ))
      );
    }
    case 'trip-planner':
      trips[n(0)]!.hidden = false;
      return [30, 7, 1, 0]
        .map(
          (days, i) =>
            addDays(values[1]!, -days) +
            ' · ' +
            t(
              '查護照效期、簽證與轉機要求|核對入境表開放時間、保險和付款|檢查電池、藥品和行李重量|帶好護照、訂房證明與回程資訊',
              'Verify passport, visas and transit|Check arrival forms, insurance and payments|Check batteries, medication and weight|Bring passport, bookings and return details',
            ).split('|')[i],
        )
        .join('\n');
    case 'taiwan-customs':
      return [
        t(
          '鮮果實禁止攜入。入境前丟進農畜產品棄置箱。',
          'Fresh fruit is prohibited. Use the quarantine disposal bin.',
        ),
        t(
          '充分乾燥等高度加工且無病蟲害風險的植物產品免植物檢疫。含肉或未完全乾燥另查。',
          'Highly processed pest-free plant products are exempt from plant quarantine. Check meat ingredients or partial drying separately.',
        ),
        t(
          '建議不要帶。真空包裝也要申報檢疫，缺輸出國檢疫證明或檢疫不合格不得輸入。',
          'Leave meat behind. Even vacuum packs need declaration, export certification and inspection.',
        ),
        t(
          '先看調理包。含肉塊、肉末請不要帶；確認屬供人食用的高溫滅菌罐頭或軟罐頭，才適用該動物檢疫豁免。無法辨別請申報。',
          'Inspect the sachet. Leave meat pieces behind. The canned food exemption requires confirmed high-temperature sterilization, including retort pouches. Declare if unsure.',
        ),
        t(
          '自用每種最多 12 包裝，總計 36。超量先查食藥署專案許可並申報。',
          'Personal use: up to 12 packs per type and 36 total. Check special permits and declare excess.',
        ),
        t(
          '一般處方藥無證明最多兩個月；有證明依合理處方量，最高六個月。針劑、管制藥須附證明，管制藥限本人治療。',
          'Ordinary prescriptions: two months without documentation, prescribed amount up to six months with proof. Injections and controlled drugs require proof; controlled drugs for own treatment only.',
        ),
        t(
          '年滿 18 歲免稅 1.5 公升。超額走紅線確認限量及稅費。',
          'Age 18+: 1.5 litres duty free. Declare excess to check limits and duty.',
        ),
        t(
          '年滿 20 歲捲菸免稅 200 支。超額走紅線，電子煙不適用。',
          'Age 20+: 200 cigarettes duty free. Declare excess. Excludes vapes.',
        ),
        t('禁止輸入電子煙與組合元件，請勿攜帶。', 'Do not bring vapes or their components. Import is prohibited.'),
        t(
          '先查產地與品種限制。須主動申請檢疫並備輸出國植物檢疫證明，禁止攜帶土壤。',
          'Check origin and species restrictions. Declare for inspection with export phytosanitary certification. No soil.',
        ),
      ][n(0)]!;
    default:
      return invalid;
  }
}
form.querySelector('button')!.disabled = false;
form.addEventListener('input', () => {
  answer.textContent = '';
  trips.forEach((x) => (x.hidden = true));
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  answer.textContent = result();
  answer.focus();
});
