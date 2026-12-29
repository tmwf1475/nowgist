import type { Guide } from './guide-schema';
import type { Locale } from './i18n';
import { shuttleRoutes } from './shuttle';
import { trailRows } from './trails';
import { pairPriority } from './route-pair';

type Route = ReturnType<typeof shuttleRoutes>[number];
type Trail = ReturnType<typeof trailRows>[number];
type Stop = Route['stops'][number];

function unique(stops: Stop[]) {
  return [...new Map(stops.map(s => [s.name, s])).values()];
}

/** Compare names only. A shared name cannot establish physical proximity or a connection. */
export function compareStops(left: Stop[], right: Stop[]) {
  const a = unique(left);
  const b = unique(right);
  const inA = new Set(a.map(s => s.name));
  const inB = new Set(b.map(s => s.name));
  return {
    shared: a.filter(s => inB.has(s.name)),
    onlyHere: a.filter(s => !inB.has(s.name)),
    onlyThere: b.filter(s => !inA.has(s.name)),
  };
}

function stopComparison(route: Route, routes: Route[]) {
  const matches = routes.filter(r => r.slug !== route.slug && r.stops.length).map(other => {
    const stops = compareStops(route.stops, other.stops);
    return {other, ...stops, priority:pairPriority(route.slug,other.slug,stops.shared.length)};
  }).filter(m => m.priority).sort((a,b) => b.priority - a.priority);
  const best = matches[0];
  if (!best) return;
  return { kind:'bus' as const, here:route.label, there:best.other.label,
    slug:best.other.slug, source:best.other.source,
    shared:best.shared, onlyHere:best.onlyHere, onlyThere:best.onlyThere };
}

function trailComparison(trail: Trail, trails: Trail[]) {
  const others = trails.filter(r => r.slug !== trail.slug && r.counties.some(c => trail.counties.includes(c)));
  const score = (r: Trail) => Number(r.grade === trail.grade) + Number(r.duration === trail.duration);
  others.sort((a,b) => score(b) - score(a));
  return others.length ? { kind:'trail' as const, rows:[trail,...others.slice(0,2)] } : undefined;
}

export type TravelComparison = ReturnType<typeof stopComparison> | ReturnType<typeof trailComparison>;

export function travelComparisons(zh: Guide[], guides: Guide[], locale: Locale) {
  const result = new Map<string, TravelComparison>();
  const routes = shuttleRoutes(guides,locale).filter(r=>r.stops.length);
  const trails = trailRows(zh,guides);
  for (const route of routes) result.set(route.slug,stopComparison(route,routes));
  for (const trail of trails) result.set(trail.slug,trailComparison(trail,trails));
  return result;
}
