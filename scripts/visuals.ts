// Diagram helper.
//   tsx scripts/visuals.ts stamp <kind/id...>   record which article text the diagram was written from
//   tsx scripts/visuals.ts check [kind/id...]   list problems (all articles when none are named)
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { articleHash, visualPath, visualProblems, type VisualKind } from '../src/lib/visuals';

const [cmd, ...args] = process.argv.slice(2);
const all = () => (['guides', 'subsidies'] as const).flatMap((k) => readdirSync(`data/${k}`).filter((f) => f.endsWith('.json')).map((f) => `${k}/${f.slice(0, -5)}`));
const targets = (args.length ? args : all()).map((a) => a.split('/') as [VisualKind, string]);

if (cmd === 'stamp') {
  for (const [kind, id] of targets) {
    const data = JSON.parse(readFileSync(visualPath(kind, id), 'utf8'));
    const source = articleHash(kind, JSON.parse(readFileSync(`data/${kind}/${id}.json`, 'utf8')));
    writeFileSync(visualPath(kind, id), `${JSON.stringify({ source, visuals: data.visuals }, null, 1)}\n`);
  }
  console.log(`stamped ${targets.length}`);
} else if (cmd === 'check') {
  let bad = 0;
  for (const [kind, id] of targets) {
    const problems = visualProblems(kind, id);
    if (problems.length) { bad += 1; console.log(`${kind}/${id}\n  ${problems.join('\n  ')}`); }
  }
  console.log(`${targets.length - bad} of ${targets.length} ok`);
  if (bad) process.exitCode = 1;
} else {
  console.log('usage: stamp <kind/id...> | check [kind/id...]');
}
