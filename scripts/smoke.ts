import { loadSubsidies } from '../src/lib/load';
import { checkFormIsInert, findBrokenLinks, missingPages } from '../src/lib/smoke';

const distDir = process.argv[2] ?? 'dist';
const ids = loadSubsidies().map((s) => s.id);

const missing = missingPages(distDir, ids);
const broken = findBrokenLinks(distDir);
// a missing check page is already reported by missingPages
const inert = missing.includes('zh-tw/check/index.html') ? [] : checkFormIsInert(distDir);

for (const p of missing) console.error(`✗ missing page: ${p}`);
for (const b of broken) console.error(`✗ broken link: ${b}`);
for (const p of inert) console.error(`✗ ${p}`);

if (missing.length > 0 || broken.length > 0 || inert.length > 0) process.exit(1);
console.log(`✓ ${distDir}: ${ids.length} subsidy pages, all required pages present, no broken internal links`);
