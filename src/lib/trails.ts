import type { Guide } from './guide-schema';
import { COUNTIES } from './schema';
import trailLinks from './trail-links.json';

const fields = ['步道位置','步道全長','難度分級','最高海拔','路面狀況','路程規劃'] as const;

// Match translations by row, keeping the original place names for county filters.
export function trailRows(originals: Guide[], localized: Guide[]) {
  const originalsById = new Map(originals.map(g => [g.slug,g]));
  return localized.flatMap(g => {
    const zh = originalsById.get(g.slug);
    if (!zh) return [];
    const source = zh.sources.find(s => Object.hasOwn(trailLinks,s.url));
    if (!source) return [];
    const section = zh.sections.findIndex(s => s.heading === '基本資料');
    const original = zh.sections[section]?.blocks.find(b=>b.type === 'table');
    const translated = g.sections[section]?.blocks.find(b=>b.type === 'table');
    if (!original || !translated) throw new Error(`Missing trail data: ${g.slug}`);
    const value = (field: typeof fields[number]) => {
      const index = original.rows.findIndex(row => row[0] === field);
      const text = translated.rows[index]?.[1];
      if (!text) throw new Error(`Missing ${field}: ${g.slug}`);
      return text;
    };
    const location = original.rows.find(row=>row[0]==='步道位置')![1]!;
    return [{
      slug:g.slug, title:g.title.split(/[：:]/)[0], checked:g.checked,
      counties:COUNTIES.filter(c=>location.includes(c)), place:value('步道位置'),
      grade:value('難度分級'), length:value('步道全長'), duration:value('路程規劃'),
      altitude:value('最高海拔'), surface:value('路面狀況'),
      different:zh.sections.some(s=>s.heading.startsWith('官網兩處')),
      warning:g.sections.flatMap(s=>s.blocks).find(b=>b.type==='warn')?.text,
      status:(trailLinks as Record<string,string>)[source.url]!,
    }];
  });
}
