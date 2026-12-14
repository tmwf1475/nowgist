// Translation helper.
//   tsx scripts/en.ts todo [maxChars]   print untranslated Chinese strings, numbered
//   tsx scripts/en.ts pack <file...>    turn "@kind/id" + "n text" files into data/en/*.json
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { sourceHash, sourceStrings, toEnglish, translationPath, type ContentKind } from '../src/lib/en-content';

const source = (kind: ContentKind, id: string) => JSON.parse(readFileSync(`data/${kind}/${id}.json`, 'utf8'));
const [cmd, ...args] = process.argv.slice(2);

if (cmd === 'todo') {
  const max = Number(args[0] ?? 8000);
  let used = 0;
  let left = 0;
  for (const kind of ['plans', 'guides', 'subsidies'] as const) {
    for (const f of readdirSync(`data/${kind}`).filter((x) => x.endsWith('.json')).sort()) {
      const id = f.slice(0, -5);
      const obj = source(kind, id);
      if (toEnglish(kind, id, obj)) continue;
      const strings = sourceStrings(kind, obj);
      const size = strings.join('').length;
      if (used >= max) { left += size; continue; }
      used += size;
      console.log(`@${kind}/${id} (${strings.length})`);
      strings.forEach((s, i) => console.log(`${i + 1} ${s}`));
    }
  }
  console.log(`# chars shown ${used}, still left after this ${left}`);
} else if (cmd === 'pack') {
  let ok = 0;
  const bad: string[] = [];
  for (const file of args) {
    for (const chunk of readFileSync(file, 'utf8').split(/^@/m).slice(1)) {
      const [head, ...lines] = chunk.split('\n').filter((l) => l.trim() !== '');
      const [kind, id] = head!.split(' ')[0]!.split('/') as [ContentKind, string];
      const strings = sourceStrings(kind, source(kind, id));
      const text: string[] = [];
      lines.forEach((l) => {
        const m = /^(\d+) (.*)$/.exec(l);
        if (m && Number(m[1]) === text.length + 1) text.push(m[2]!.trim());
      });
      if (text.length !== strings.length || lines.length !== strings.length) {
        bad.push(`${kind}/${id}: need ${strings.length}, got ${text.length} in order of ${lines.length} lines`);
        continue;
      }
      const out = translationPath(kind, id);
      mkdirSync(dirname(out), { recursive: true });
      writeFileSync(out, `${JSON.stringify({ source: sourceHash(kind, source(kind, id)), text }, null, 1)}\n`);
      ok += 1;
    }
  }
  console.log(`packed ${ok}`);
  if (bad.length) { console.log(bad.join('\n')); process.exitCode = 1; }
} else {
  console.log('usage: todo [maxChars] | pack <file...>');
}
