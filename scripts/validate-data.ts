import { subsidyIdsIn, validatePlansDir } from '../src/lib/plans';
import { validateGuidesDir } from '../src/lib/guides';
import { validateDir } from '../src/lib/validate';

const dir = process.env.DATA_DIR ?? 'data/subsidies';
const plansDir = process.env.PLANS_DIR ?? 'data/plans';

const guidesDir = process.env.GUIDES_DIR ?? 'data/guides';

const groups = [
  { label: guidesDir, failures: validateGuidesDir(guidesDir) },
  { label: dir, failures: validateDir(dir) },
  { label: plansDir, failures: validatePlansDir(plansDir, subsidyIdsIn(dir)) },
];

let bad = false;
for (const { label, failures } of groups) {
  if (failures.length === 0) {
    console.log(`✓ ${label}: all data files valid`);
    continue;
  }
  bad = true;
  for (const f of failures) {
    console.error(`✗ ${label}/${f.file}`);
    for (const e of f.errors) console.error(`    ${e}`);
  }
}
if (bad) process.exit(1);
