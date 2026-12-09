import { loadSubsidies } from '../src/lib/load';
import { findBrokenLinks, missingPages } from '../src/lib/smoke';

const distDir = process.argv[2] ?? 'dist';
const ids = loadSubsidies().map((s) => s.id);

const missing = missingPages(distDir, ids);
const broken = findBrokenLinks(distDir);

for (const p of missing) console.error(`✗ missing page: ${p}`);
for (const b of broken) console.error(`✗ broken link: ${b}`);

if (missing.length > 0 || broken.length > 0) process.exit(1);
console.log(`✓ ${distDir}: ${ids.length} subsidy pages, all required pages present, no broken internal links`);
