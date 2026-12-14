import type { Category, County, IncomeBand, Status } from './schema';
import type { Locale } from './i18n/format';
import type { Insurance, Role } from './plan-schema';

export const CATEGORY_LABELS: Record<Category, string> = {
  housing: '住宅與租屋',
  family: '家庭與育兒',
  education: '教育與就學',
  employment: '就業與創業',
  senior: '長者照顧',
  other: '其他',
};

export const STATUS_LABELS: Record<Status, string> = {
  student: '學生',
  worker: '上班族',
  jobseeker: '待業中',
  retiree: '退休',
  other: '其他',
};

export const INCOME_LABELS: Record<IncomeBand, string> = {
  low: '低收入戶',
  midlow: '中低收入戶',
  general: '一般戶',
};

export const ROLE_LABELS: Record<Role, string> = {
  mother: '媽媽',
  father: '爸爸',
};

export const INSURANCE_LABELS: Record<Insurance, string> = {
  labor: '勞保',
  civil: '公保',
  military: '軍保',
  farmer: '農保',
  other: '其他或無投保',
};

const EN = {
  category: {
    housing: 'Housing and rent',
    family: 'Family and childcare',
    education: 'Education',
    employment: 'Work and business',
    senior: 'Seniors',
    other: 'Other',
  } satisfies Record<Category, string>,
  status: { student: 'Student', worker: 'Employed', jobseeker: 'Looking for work', retiree: 'Retired', other: 'Other' } satisfies Record<Status, string>,
  income: { low: 'Low-income household', midlow: 'Lower-middle-income household', general: 'Other household' } satisfies Record<IncomeBand, string>,
  role: { mother: 'Mother', father: 'Father' } satisfies Record<Role, string>,
  insurance: {
    labor: 'Labor Insurance', civil: 'Civil Servant Insurance', military: 'Military Insurance',
    farmer: 'Farmer Insurance', other: 'Other or none',
  } satisfies Record<Insurance, string>,
};

const ZH = { category: CATEGORY_LABELS, status: STATUS_LABELS, income: INCOME_LABELS, role: ROLE_LABELS, insurance: INSURANCE_LABELS };

export const labels = (locale: Locale = 'zh'): typeof ZH => (locale === 'en' ? EN : ZH);

const COUNTY_EN: Record<County, string> = {
  臺北市: 'Taipei City', 新北市: 'New Taipei City', 桃園市: 'Taoyuan City', 臺中市: 'Taichung City', 臺南市: 'Tainan City',
  高雄市: 'Kaohsiung City', 基隆市: 'Keelung City', 新竹市: 'Hsinchu City', 新竹縣: 'Hsinchu County',
  嘉義市: 'Chiayi City', 嘉義縣: 'Chiayi County', 苗栗縣: 'Miaoli County', 彰化縣: 'Changhua County',
  南投縣: 'Nantou County', 雲林縣: 'Yunlin County', 屏東縣: 'Pingtung County', 宜蘭縣: 'Yilan County', 花蓮縣: 'Hualien County',
  臺東縣: 'Taitung County', 澎湖縣: 'Penghu County', 金門縣: 'Kinmen County', 連江縣: 'Lienchiang County',
};

export const countyName = (county: County, locale: Locale = 'zh'): string => (locale === 'en' ? COUNTY_EN[county] : county);

/** Joins a list the way each language writes one. */
export const joinList = (items: readonly string[], locale: Locale = 'zh') => items.join(locale === 'en' ? ', ' : '、');
