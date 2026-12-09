import { validateDir } from '../src/lib/validate';

const dir = process.env.DATA_DIR ?? 'data/subsidies';
const failures = validateDir(dir);

if (failures.length === 0) {
  console.log(`✓ ${dir}: all data files valid`);
} else {
  for (const f of failures) {
    console.error(`✗ ${dir}/${f.file}`);
    for (const e of f.errors) console.error(`    ${e}`);
  }
  process.exit(1);
}
