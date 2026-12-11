import { PLAN_LINKS } from './nav';

export type HomeSectionId =
  | 'hero' | 'stats' | 'closing' | 'planners' | 'toolbox' | 'scenarios' | 'counties' | 'recent' | 'how';

export interface HomeStats { subsidies: number; counties: number; plans: number; tools: number }
export interface HomeStatsInput { subsidyCount: number; countiesWithData: number; planIds: string[]; toolCount: number }
export interface HomeInput { subsidyCount: number; closingCount: number; recentCount: number; planIds: string[]; toolCount: number }

const knownPlans = (ids: string[]) => ids.filter((id) => Object.hasOwn(PLAN_LINKS, id));

export function homeSections(i: HomeInput): HomeSectionId[] {
  const out: HomeSectionId[] = ['hero', 'stats'];
  if (i.closingCount > 0) out.push('closing');
  if (knownPlans(i.planIds).length > 0) out.push('planners');
  out.push('toolbox', 'scenarios', 'counties');
  // Future: insert the `travel` section id here (after 'counties', before 'recent').
  if (i.recentCount > 0) out.push('recent');
  out.push('how');
  return out;
}

export function homeStats(i: HomeStatsInput): HomeStats {
  return { subsidies: i.subsidyCount, counties: i.countiesWithData, plans: knownPlans(i.planIds).length, tools: i.toolCount };
}
