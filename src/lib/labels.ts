import type { Category, IncomeBand, Status } from './schema';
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
