import { sitePrefix } from './guides-href';
import { t, type Locale } from './i18n';
import { birthCompareLink, planLinks, type NavLink } from './nav';
import type { SearchEntry } from './search';
import { toolsFor, toolHref } from './tools';

export function readerTools(locale: Locale, planIds: readonly string[]) {
  const links = new Map<string, NavLink>();
  for (const { id } of toolsFor(locale)) {
    const item = t(locale).tools.items[id]!;
    links.set(id, { label: item.name, desc: item.desc, href: toolHref(id, locale) });
  }
  links.set('birth-compare', birthCompareLink(locale));
  const plans = planLinks(locale);
  for (const id of planIds) if (plans[id]) links.set(id, plans[id]);
  links.set('check', { label: locale === 'en' ? 'Subsidy eligibility check' : '補助資格檢查',
    desc: locale === 'en' ? 'Find subsidies that may fit your circumstances.' : '依照你的情況，找出可能符合的補助。', href: `${sitePrefix(locale)}/check/` });
  return links;
}

export function toolEntries(locale: Locale, planIds: readonly string[]): SearchEntry[] {
  const aliases: Record<string, string[]> = locale === 'en' ? {
    'taiwan-customs':['customs','food','medicine','taiwan import rules'], 'japan-refund':['tax free','japan vat','kiosk'], paycheck:['salary','net pay'],
    'laid-off': ['job loss', 'layoff'], birth: ['newborn', 'pregnancy'], check: ['benefits'],
  } : {
    'taiwan-customs':['回台灣','回台','台灣入境','台灣海關','水果','肉乾','藥品','泡麵','可以帶嗎'],
    'japan-refund':['退稅試算','日本退稅','免稅','kiosk'], 'atm-fees':['提款手續費','海外提款','郵局海外提款'],
    paycheck:['薪水','薪資','實領','薪水試算','勞健保'], 'family-budget':['生小孩','生育補助','育兒津貼'], 'rent-support':['租屋補助','租補','租金補貼'],
    'leave-planner':['連假','春節','請假攻略','排休'], 'trip-planner':['出國','行前清單','出國準備'],
    'laid-off': ['失業時間軸', '資遣期限'], birth: ['新生兒', '小孩出生', '生育時間軸'],
    'annual-leave': ['特休試算'], overtime: ['加班費試算'], severance: ['資遣費試算'], check: ['查補助'],
  };
  return [...readerTools(locale, planIds)].map(([id, link]) => ({
    type: 'tool', category: 'tool', id, name: link.label, summary: link.desc ?? '',
    url: link.href, agency: '', counties: [], keywords: aliases[id] ?? [],
  }));
}

/** Only suggest actions that apply to the current topic. */
export function nextSteps(slug: string, subsidy = false): string[] {
  if (/birth-subsidy|birth-grant|newborn|childcare-|childrearing|maternity|parental-leave|pregnancy-work/.test(slug)) return ['birth', 'family-budget', 'birth-compare', 'maternity-benefits', 'check'];
  if (/under-2-quasi-public|preschool-|nanny-daycare-contract|early-intervention|basic-living-expense/.test(slug)) return ['family-budget', 'check'];
  if (/rent-subsidy|central-rent|low-income-housing|landlord-forbids-rent-subsidy|social-housing-subleasing|tenant-repair-responsibility|rent-tax-deduction/.test(slug)) return ['rent-support','check'];
  if (/part-time-labor-insurance-severance/.test(slug)) return ['paycheck', 'severance', 'unemployment-benefit', 'annual-leave'];
  if (/take-home-pay|minimum-wage|labor-insurance-deduction|nhi-premium-share|bonus-wage|salary-40k-50k|part-time-student-tax-refund|furlough-reduced-hours|occupational-accident-wage/.test(slug)) return ['paycheck','overtime'];
  if (/holidays-2027|leave-planning|holiday-japan/.test(slug)) return ['leave-planner','annual-leave','trip-planner'];
  if (/japan-tax-free|visit-japan|japan-pre-departure|japan-alcohol-tobacco/.test(slug)) return ['japan-refund','taiwan-customs','trip-planner'];
  if (/atm-abroad|japan-payment|credit-card-foreign|overseas-card-dcc/.test(slug)) return ['atm-fees','japan-refund'];
  if (/korea-tmoney|korea-ktx|japan-icoca|japan-shinkansen|japan-highway|travel-delay-certificate|airport-lounge|eurail-|europe-low-emission/.test(slug)) return ['trip-planner'];
  if (/foreign-visitor-taiwan-trs/.test(slug)) return ['taiwan-customs'];
  if (/taiwan-duty-free|taiwan-egate|taiwan-cash-limit|customs|power-bank-on-planes|taiwan-passport|lost-passport-abroad|thailand-arrival|korea-e-arrival|southeast-asia-visas|europe-ees|travel-insurance-types|china-travel-permit|bali-rules|europe-vat|china-mobile-pay|vietnam-|singapore-sgac|malaysia-mdac|japan-prescription|japan-animal-plant|korea-duty-free|korea-medical-beauty|usa-cbp|usa-global-entry|schengen-|australia-new-zealand|taoyuan-airport|taiwan-entry-|taiwan-return-|taiwan-airport-|airline-|dual-citizenship-taiwan/.test(slug)) return ['trip-planner','taiwan-customs'];
  if (/unemploy|laid-off|reemployment|severance|dismissal|resign-notice|unpaid-wage/.test(slug)) return ['severance', 'unemployment-benefit', 'laid-off', 'annual-leave'];
  if (/overtime|leave-planning|taiwan-leave-days|holidays-2027|annual-leave-deferral/.test(slug)) return ['annual-leave', 'overtime'];
  if (/home-loan|housing-loan|house-land-tax-|presale-contract-transfer|buying-house-closing-costs|old-house-sale|real-estate-inheritance-vs-gift/.test(slug)) return ['loan', 'check'];
  if (subsidy || /rent-subsidy|long-term-care|sickness-benefit|foreign-caregiver-respite|nhi-catastrophic-illness|nhi-outpatient-er|old-scooter-scrapping|occupational-accident-medical/.test(slug)) return ['check'];
  if (/ev-license-tax|rent-contract-notarization|etf-dividend|stock-dividend|overseas-income-750m|us-stock-sub|crypto-nft|house-tax-2-0|divorce-separation|online-seller-vat|parents-buying-house|out-of-pocket-medical|tax-dependents|taiwan-employment-gold-card/.test(slug)) return ['calculator'];
  if (/mobile-tax-filing|inheritance-inventory|unclaimed-inheritance|estate-tax-installment|foreigner-taiwan-arc|foreign-driver-license|foreigner-taiwan-nhi|taiwan-working-holiday|taiwan-visiting-visa/.test(slug)) return ['date-calc'];
  if (/foreign-visitor-easycard/.test(slug)) return ['shuttle-compare', 'trip-planner'];
  return [];
}
