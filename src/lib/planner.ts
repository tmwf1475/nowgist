import { addDays, addMonths, daysBetween } from './dates';
import type { Insurance, Plan, PlanStep, Role } from './plan-schema';
import type { County, IncomeBand } from './schema';

export type DatedTiming = Extract<PlanStep['timing'], { kind: 'dated' }>;

export interface Answers {
  role: Role;
  dueDate?: string;
  birthDate?: string;
  separationDate?: string;
  county?: County;
  insurance?: Insurance;
  incomeBand?: IncomeBand;
}

export type StepStatus = 'overdue' | 'soon' | 'upcoming' | 'open' | 'undated';

export interface TimelineItem {
  step: PlanStep;
  date: string | null;
  estimated: boolean;
  status: StepStatus;
  rule: string | null;
}

export interface TimelinePhase { id: string; label: string; items: TimelineItem[] }
export interface Timeline { phases: TimelinePhase[]; total: number; next: TimelineItem | null }

const ANCHOR_LABELS = { dueDate: '預產期', birthDate: '出生日', separationDate: '離職日' } as const;
const UNIT_LABELS = { days: '天', weeks: '週', months: '個月' } as const;
const SOON_DAYS = 30;

export function ruleText(t: DatedTiming): string {
  const label = ANCHOR_LABELS[t.anchor];
  const { amount, unit, direction } = t.offset;
  const span = `${amount}${UNIT_LABELS[unit]}`;
  if (direction === 'before') {
    return t.bound === 'deadline' ? `${label}前${span}須完成` : `${label}前${span}起可開始`;
  }
  if (t.bound === 'deadline') return `${label}後${span}內`;
  return amount === 0 ? `${label}當日起` : `${label}後${span}起`;
}

export function stepApplies(step: PlanStep, a: Answers): boolean {
  const f = step.appliesTo;
  if (!f) return true;
  const ok = <T,>(list: readonly T[] | undefined, v: T | undefined) => !list || v === undefined || list.includes(v);
  return ok(f.roles, a.role) && ok(f.insurance, a.insurance) && ok(f.counties, a.county) && ok(f.incomeBands, a.incomeBand);
}

function shift(date: string, o: DatedTiming['offset']): string {
  const n = o.direction === 'before' ? -o.amount : o.amount;
  if (o.unit === 'days') return addDays(date, n);
  if (o.unit === 'weeks') return addDays(date, n * 7);
  return addMonths(date, n);
}

type Resolved = 'skip' | { date: string | null; estimated: boolean };

function resolveAnchor(anchor: DatedTiming['anchor'], a: Answers): Resolved {
  if (anchor === 'separationDate') return { date: a.separationDate ?? null, estimated: false };
  if (anchor === 'birthDate') {
    if (a.birthDate) return { date: a.birthDate, estimated: false };
    if (a.dueDate) return { date: a.dueDate, estimated: true };
    return { date: null, estimated: false };
  }
  if (a.birthDate) return 'skip';
  return { date: a.dueDate ?? null, estimated: false };
}

function statusOf(t: DatedTiming, date: string, today: string): StepStatus {
  const diff = daysBetween(today, date);
  if (t.bound === 'opens') return diff <= 0 ? 'open' : 'upcoming';
  if (diff < 0) return 'overdue';
  return diff <= SOON_DAYS ? 'soon' : 'upcoming';
}

function byDate(x: TimelineItem, y: TimelineItem): number {
  if (x.date === y.date) return 0;
  if (x.date === null) return 1;
  if (y.date === null) return -1;
  return x.date < y.date ? -1 : 1;
}

export function buildTimeline(plan: Plan, answers: Answers, today: string): Timeline {
  const byPhase = new Map<string, TimelineItem[]>();
  for (const step of plan.steps) {
    if (!stepApplies(step, answers)) continue;
    let item: TimelineItem;
    if (step.timing.kind === 'none') {
      item = { step, date: null, estimated: false, status: 'undated', rule: null };
    } else {
      const t = step.timing;
      const anchor = resolveAnchor(t.anchor, answers);
      if (anchor === 'skip') continue;
      if (anchor.date === null) {
        item = { step, date: null, estimated: false, status: 'undated', rule: ruleText(t) };
      } else {
        const date = shift(anchor.date, t.offset);
        item = { step, date, estimated: anchor.estimated, status: statusOf(t, date, today), rule: ruleText(t) };
      }
    }
    byPhase.set(step.phase, [...(byPhase.get(step.phase) ?? []), item]);
  }

  const phases: TimelinePhase[] = [];
  for (const ph of plan.phases) {
    const list = byPhase.get(ph.id);
    if (list && list.length > 0) phases.push({ id: ph.id, label: ph.label, items: [...list].sort(byDate) });
  }
  const all = phases.flatMap((p) => p.items);
  const upcoming = all.filter((i) => i.date !== null && (i.status === 'soon' || i.status === 'upcoming')).sort(byDate);
  return { phases, total: all.length, next: upcoming[0] ?? null };
}
