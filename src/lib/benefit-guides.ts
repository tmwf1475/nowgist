import type { SubsidyView } from './load';
import type { Locale } from './i18n/format';

/** Reader questions group schemes by purpose, never by an assumption that they can be combined. */
export const benefitGroups = [
  {
    zh:'孩子出生後，要查哪一種給付？', en:'Which benefit applies after a birth?',
    ids:['birth-grant','labor-insurance-maternity-benefit','parental-leave-allowance'],
    check:['先看生產時的投保身分，再看是否有辦留職停薪。地方生育獎勵金另依設籍地確認。','Check insurance at the time of birth, then whether parental leave was arranged. Check municipal grants separately by household registration.'],
  },
  {
    zh:'自己照顧或送托，先查哪一項？', en:'Care at home or with a provider?',
    ids:['childcare-allowance-under-2','childcare-subsidy-under-2'],
    check:['先確認照顧方式和托育機構類型。轉換照顧方式前，向受理單位核對原給付停發和新給付開始的月份。','Check the care arrangement and the provider type. Before switching, ask when the previous benefit ends and the new one starts.'],
  },
  {
    zh:'待業、受訓、已找到工作，分別要查什麼？', en:'Looking for work, training or back at work?',
    ids:['unemployment-benefit','job-training-living-allowance','early-reemployment-bonus'],
    check:['依目前狀態選擇要查的項目。把退保紀錄、職訓安排及重新加保日期分開核對，別將各項金額直接加總。','Compare the insurance withdrawal, training arrangements and re-enrolment dates separately. Do not add the listed amounts together.'],
  },
  {
    zh:'租屋時，哪些補貼需要分開核對？', en:'Which housing benefits should I check?',
    ids:['central-rent-subsidy-300b','low-income-housing-subsidy','disability-rent-and-home-loan-subsidy'],
    check:['先確認租屋地、戶籍地和申請人身分。已接受其他住宅協助時，送件前先問能否併用。','Check the rental address, registered residence and applicant status. Ask about compatibility with other housing support before filing.'],
  },
  {
    zh:'退休後，這些錢各看哪份紀錄？', en:'Which retirement records should I look up?',
    ids:['labor-insurance-old-age-benefit','labor-pension-retirement-benefit','national-pension-old-age-annuity'],
    check:['分開查勞保年資、勞退個人專戶及國保投保紀錄。比較請領方式時，先確認過去是否領過老年給付。','Check labor insurance periods, the individual pension account and national pension records separately. Note any past claims before comparing options.'],
  },
  {
    zh:'家人過世，怎麼區分喪葬費和遺屬給付？', en:'Funeral expenses or survivor payments?',
    ids:['labor-insurance-death-benefit','national-pension-funeral-benefit','national-pension-survivor-annuity'],
    check:['先確認亡者的保險身分，再分別核對支付喪葬費的人和遺屬的請領條件。','Check the deceased person’s insurance first. Separately check the conditions for the person paying funeral costs and for surviving family members.'],
  },
  {
    zh:'照顧長者，誰是申請人？', en:'Who applies for elder care support?',
    ids:['long-term-care-services','mid-low-income-elderly-living-allowance','mid-low-income-elderly-special-care-allowance'],
    check:['先分清要找照顧服務、長者的生活費，或照顧者本人的津貼，再準備相應的評估與身分資料。','Separate care services, living expenses for the older adult and support for the caregiver before gathering assessment records.'],
  },
  {
    zh:'就醫負擔和每月保費怎麼分？', en:'Monthly premiums or charges at a visit?',
    ids:['nhi-copay-exemption','low-income-nhi-premium-subsidy','unemployed-nhi-premium-subsidy','nhi-premium-government-subsidy'],
    check:['先看費用出現在醫療收據還是健保繳款單。若是眷屬的費用，也要核對依附加保的時間。','Identify whether the charge appears on a medical receipt or a premium bill. For dependants, also check when coverage began.'],
  },
  {
    zh:'繳學費前，先查減免、助學金還是貸款？', en:'Fee waivers, study grants or loans?',
    ids:['tuition-waiver-low-income-students','college-disadvantaged-student-grant','student-loan-tuition'],
    check:['先問學校減免是否已反映在繳費單上，再核對剩餘費用、補助限制與貸款還款條件。','Ask the school which waivers are already shown on the bill. Check the remaining balance, grant restrictions and loan repayment terms.'],
  },
];

export interface BenefitComparison {
  heading: string;
  note: string;
  rows: Pick<SubsidyView,'id'|'name'|'summary'|'sourceUrl'|'lastVerified'>[];
}

export function benefitComparisons(all: SubsidyView[], locale: Locale) {
  const active = new Map(all.filter(s=>!s.expired && !s.stale).map(s=>[s.id,s]));
  const comparisons = new Map<string, BenefitComparison>();
  for (const group of benefitGroups) {
    const rows = group.ids.flatMap(id => {
      const item = active.get(id);
      if (!item) return [];
      const {name, summary, sourceUrl, lastVerified} = item;
      return [{id,name,summary,sourceUrl,lastVerified}];
    });
    if (rows.length < 2) continue;
    for (const row of rows) comparisons.set(row.id, { heading:group[locale],note:group.check[locale==='zh'?0:1]!,rows });
  }
  return comparisons;
}
