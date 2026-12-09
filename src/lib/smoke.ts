import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

function listHtml(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listHtml(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

export function findBrokenLinks(distDir: string): string[] {
  const broken: string[] = [];
  for (const file of listHtml(distDir)) {
    const html = readFileSync(file, 'utf8');
    for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)[^"]*"/g)) {
      const path = m[1];
      if (path.startsWith('//')) continue;
      const target = path.endsWith('/') ? join(distDir, path, 'index.html') : join(distDir, path);
      if (!existsSync(target)) broken.push(`${relative(distDir, file)} -> ${path}`);
    }
  }
  return broken;
}

const REQUIRED = [
  'index.html',
  'about/index.html',
  'privacy/index.html',
  'zh-tw/index.html',
  'zh-tw/check/index.html',
];

export function missingPages(distDir: string, subsidyIds: string[]): string[] {
  const wanted = [...REQUIRED, ...subsidyIds.map((id) => `zh-tw/subsidies/${id}/index.html`)];
  return wanted.filter((p) => !existsSync(join(distDir, p)));
}
