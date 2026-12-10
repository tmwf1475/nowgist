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
      // trailingSlash: 'always' means a slashless path is only valid if it is a real file
      const ok = path.endsWith('/')
        ? existsSync(join(distDir, path, 'index.html'))
        : existsSync(join(distDir, path)) && statSync(join(distDir, path)).isFile();
      if (!ok) broken.push(`${relative(distDir, file)} -> ${path}`);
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

export function checkFormIsInert(distDir: string): string[] {
  const file = join(distDir, 'zh-tw/check/index.html');
  if (!existsSync(file)) return ['check page missing: zh-tw/check/index.html'];
  // The header search form (data-search) legitimately has an enabled submit button.
  const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
  if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
    return ['check page submit button must be disabled in static HTML'];
  }
  return [];
}

export function missingExtraPages(distDir: string, paths: string[]): string[] {
  return paths.filter((p) => !existsSync(join(distDir, p)));
}

export function missingNoindex(distDir: string, files: string[]): string[] {
  const bad: string[] = [];
  for (const f of files) {
    const full = join(distDir, f);
    const html = existsSync(full) ? readFileSync(full, 'utf8') : '';
    if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(html)) {
      bad.push(`${f} must carry <meta name="robots" content="noindex">`);
    }
  }
  return bad;
}

/** Pages whose subsidy list is empty must be noindex; pages with items must stay indexable. */
export function splitByEmpty(pages: { file: string; count: number }[]): { empty: string[]; filled: string[] } {
  return {
    empty: pages.filter((p) => p.count === 0).map((p) => p.file),
    filled: pages.filter((p) => p.count > 0).map((p) => p.file),
  };
}

export function unexpectedNoindex(distDir: string, files: string[]): string[] {
  const bad: string[] = [];
  for (const f of files) {
    const full = join(distDir, f);
    if (!existsSync(full)) continue;
    if (/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/.test(readFileSync(full, 'utf8'))) {
      bad.push(`${f} has items and must not be noindex`);
    }
  }
  return bad;
}

export function planFormsAreInert(distDir: string, planIds: string[]): string[] {
  const problems: string[] = [];
  for (const id of planIds) {
    const rel = `zh-tw/plan/${id}/index.html`;
    const file = join(distDir, rel);
    if (!existsSync(file)) {
      problems.push(`plan page missing: ${rel}`);
      continue;
    }
    const html = readFileSync(file, 'utf8').replace(/<form\b[^>]*\bdata-search\b[^>]*>[\s\S]*?<\/form>/g, '');
    const buttons = [...html.matchAll(/<button\b[^>]*>/g)].map((m) => m[0]).filter((b) => /\btype=["']?submit/.test(b));
    if (buttons.length === 0 || buttons.some((b) => !/\sdisabled(?=[\s=>/])/.test(b))) {
      problems.push(`plan page ${rel}: submit button must be disabled in static HTML`);
    }
  }
  return problems;
}
